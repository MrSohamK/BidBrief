import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { answerWithEvidence, embed, extractFindings } from "@/lib/ai";
import { guestCookie } from "@/lib/config";
import { apiError, readJson, RequestError } from "@/lib/http";

export const maxDuration = 60;

const limits = new Map<string, number>();
let windowEnd = 0;
let calls = 0;
let inFlight = 0;

function beginAnalysis(request: NextRequest) {
  const now = Date.now();
  if (now >= windowEnd) {
    limits.clear();
    windowEnd = now + 60_000;
    calls = 0;
  }
  // Vercel sets this header at ingress. Local runs share a single bucket.
  const address = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for") ?? "unknown" : "local";
  const count = limits.get(address) ?? 0;
  if (count >= 30 || calls >= 120 || inFlight >= 8) {
    throw new RequestError("Guest analysis is busy. Wait a minute and resume.", 429);
  }
  limits.set(address, count + 1);
  calls++;
  inFlight++;
  return () => { inFlight--; };
}

const chunk = z.object({ ordinal: z.number().int().min(0).max(479), page: z.number().int().min(1).max(120), body: z.string().min(1).max(1400) });
const question = z.string().trim().min(1).max(600);
const inputSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("extract"), kind: z.enum(["company", "tender"]), chunks: z.array(chunk).min(1).max(10) }),
  z.object({ action: z.literal("index"), chunks: z.array(chunk).min(1).max(20) }),
  z.object({ action: z.literal("query"), question }),
  z.object({ action: z.literal("answer"), question, chunks: z.array(chunk).max(8) }),
]);

export async function POST(request: NextRequest) {
  try {
    if (request.cookies.get(guestCookie)?.value !== "1") throw new RequestError("Start a guest session first.", 401);
    if (!request.headers.has("origin")) throw new RequestError("Open BidBrief to use guest analysis.", 403);
    const input = await readJson(request, inputSchema, 192 * 1024);
    const endAnalysis = beginAnalysis(request);
    try {
      let result;
      switch (input.action) {
        case "extract":
          result = await extractFindings(input.chunks, input.kind);
          break;
        case "index":
          result = await embed(input.chunks.map(item => item.body), "document");
          break;
        case "query":
          [result] = await embed([input.question], "query");
          break;
        case "answer":
          result = await answerWithEvidence(input.question, input.chunks);
          break;
      }
      return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
    } finally {
      endAnalysis();
    }
  } catch (error) {
    return apiError(error);
  }
}
