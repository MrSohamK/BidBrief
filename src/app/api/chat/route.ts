import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { answerWithEvidence, embed } from "@/lib/ai";
import { type Chunk } from "@/lib/domain";
import { apiError, apiInput, applyRate, dbResult, RequestError } from "@/lib/http";
import { keywordQuery } from "@/lib/tender-search";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const { client, userId, input } = await apiInput(request, z.object({ tender: z.uuid(), question: z.string().trim().min(1).max(600) }));
    const tender = dbResult(await client.from("tenders").select("id, company_id, document_id, documents!inner(status, processing_jobs(retrieval))")
      .eq("id", input.tender).eq("owner_id", userId).maybeSingle(), "The tender could not be loaded.") as
      { id: string; company_id: string; document_id: string; documents: { status: string; processing_jobs: { retrieval: "hybrid" | "full_text" } | null } } | null;
    if (!tender) throw new RequestError("This tender could not be found.", 404);
    if (tender.documents.status !== "ready") throw new RequestError("Finish processing the tender PDF before asking questions.", 409);
    if (!process.env.GEMINI_API_KEY) throw new RequestError("Connect Gemini to ask questions about a tender.", 503);
    await applyRate(client, "chat");
    let vector: number[] | null = null;
    if (tender.documents.processing_jobs?.retrieval === "hybrid") {
      vector = await embed([input.question], "query").then(result => result[0]).catch(() => null);
    }
    const chunks = dbResult(await client.rpc("bidbrief_search", {
      p_document: tender.document_id, p_company: tender.company_id, p_tender: tender.id,
      p_query: keywordQuery(input.question, Boolean(vector)), p_embedding: vector ? JSON.stringify(vector) : null,
    }), "Tender evidence could not be retrieved.") as Pick<Chunk, "page" | "body">[];
    const response = await answerWithEvidence(input.question, chunks);
    const retrieval = vector ? "hybrid" : "full_text";
    const saved = dbResult(await client.rpc("bidbrief_save_chat", {
      p_tender: tender.id, p_question: input.question, p_answer: response.answer, p_citations: response.citations, p_retrieval: retrieval,
    }), "The answer could not be saved. Please try again.") as { message_id: number; sent_at: string }[];
    if (!saved?.[0]) throw new RequestError("The answer could not be saved. Please try again.", 503);
    return NextResponse.json({ ...response, retrieval, id: saved[0].message_id, created_at: saved[0].sent_at, question: input.question });
  } catch (error) {
    return apiError(error);
  }
}
