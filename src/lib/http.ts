import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { guestCookie, supabaseReady } from "./config";
import { serverClient } from "./supabase";

export class RequestError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export async function readJson<T>(request: NextRequest, schema: z.ZodType<T>, limit = 8192) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && new URL(origin).host !== host)) {
    throw new RequestError("This request could not be verified.", 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new RequestError("Send JSON for this request.", 415);
  const stream = request.body?.getReader();
  if (!stream) throw new RequestError("Enter the required fields.");
  let raw = "";
  let size = 0;
  const decoder = new TextDecoder();
  for (;;) {
    const { value, done } = await stream.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await stream.cancel();
      throw new RequestError("This request is too large.", 413);
    }
    raw += decoder.decode(value, { stream: true });
  }
  let json: unknown;
  try { json = JSON.parse(raw + decoder.decode()); } catch { throw new RequestError("Enter valid request data."); }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new RequestError("Check the required fields and try again.");
  return parsed.data;
}

export async function apiInput<T>(request: NextRequest, schema: z.ZodType<T>) {
  if (request.cookies.get(guestCookie)?.value === "1") throw new RequestError("End the guest session to use your saved workspace.", 401);
  if (!supabaseReady) throw new RequestError("Connect Supabase to use this feature.", 503);
  const input = await readJson(request, schema);
  const client = await serverClient();
  const { data, error } = await client.auth.getClaims();
  const userId = data?.claims.sub;
  if (error || !userId) throw new RequestError("Sign in to use this feature.", 401);
  return { input, client, userId };
}

export function apiError(error: unknown) {
  const status = error instanceof Error && "status" in error ? error.status : null;
  if (error instanceof Error && typeof status === "number") {
    return NextResponse.json({ error: error.message }, { status, headers: status === 429 ? { "Retry-After": "60" } : {} });
  }
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export function dbResult<T>(result: { data: T; error: { message: string } | null }, fallback: string) {
  if (!result.error) return result.data;
  const message = result.error.message;
  if (message.includes("RATE_LIMIT")) throw new RequestError("Too many requests. Try again in a minute.", 429);
  if (message.includes("DOCUMENT_LIMIT")) throw new RequestError("This workspace has reached the limit of 50 PDFs of this type.");
  if (message.includes("NOT_FOUND")) throw new RequestError("This record could not be found.", 404);
  if (message.includes("MISSING_UPLOAD")) throw new RequestError("The uploaded PDF could not be found. Upload the file again.", 409);
  if (message.includes("EVIDENCE_CHANGED")) throw new RequestError("Company evidence changed during the comparison. Run it again.", 409);
  throw new RequestError(fallback, 503);
}

export async function applyRate(client: Awaited<ReturnType<typeof serverClient>>, action: "chat" | "process" | "match") {
  const allowed = dbResult(await client.rpc("bidbrief_rate", { p_action: action }), "The request limit could not be checked.");
  if (!allowed) throw new RequestError("Too many requests. Try again in a minute.", 429);
}
