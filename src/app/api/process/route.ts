import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { AiError, embed, extractFindings } from "@/lib/ai";
import { BUCKET, type Chunk, type Document, type Finding, type Job } from "@/lib/domain";
import { DocumentError, tenderMetadata } from "@/lib/documents";
import { apiError, apiInput, applyRate, dbResult, RequestError } from "@/lib/http";
import { deriveRequirement } from "@/lib/matching";
import { extractPdf } from "@/lib/pdf";

export const maxDuration = 60;

function finalData(findings: Finding[], retrieval: Job["retrieval"], kind: Document["kind"]) {
  const items = Array.from(new Map(findings.map(finding => [
    [finding.type, finding.category, finding.evidence.page, finding.value.toLowerCase()].join("|"), finding,
  ])).values());
  if (kind === "company") return {
    retrieval,
    facts: items.map(({ category, label, value, evidence, qualifiers }) => ({ category, label, value, evidence, facts: qualifiers })),
  };
  return {
    ...tenderMetadata(items), retrieval,
    requirements: items.filter(item => item.type === "requirement").map(item => ({
      category: item.category, title: item.label, description: item.value, evidence: item.evidence, rule: deriveRequirement(item),
    })),
  };
}

export async function POST(request: NextRequest) {
  try {
    const { client, userId, input } = await apiInput(request, z.object({ id: z.uuid() }));
    const doc = dbResult(await client.from("documents").select("*").eq("id", input.id).eq("owner_id", userId).maybeSingle(), "The document could not be loaded.") as Document | null;
    if (!doc) throw new RequestError("This document could not be found.", 404);
    if (doc.status === "ready" || doc.status === "ocr_required") return NextResponse.json({ done: true, status: doc.status });
    await applyRate(client, "process");
    const claimed = dbResult(await client.rpc("bidbrief_claim", { p_id: doc.id }), "The processing job could not be opened.") as Job[];
    const job = claimed?.[0];
    if (!job) return NextResponse.json({ busy: true }, { status: 202 });
    async function checkpoint(operation: string, data: object) {
      dbResult(await client.rpc("bidbrief_checkpoint", { p_id: input.id, p_lease: job.lease_id, p_operation: operation, p_data: data }), "The processing checkpoint could not be saved. Resume after the current request expires.");
    }

    try {
      if (job.stage === "parse") {
        const blob = dbResult(await client.storage.from(BUCKET).download(doc.storage_path), "The PDF could not be downloaded from storage. Try again.");
        if (!blob) throw new RequestError("The uploaded PDF is unavailable.", 409);
        const pages = await extractPdf(new Uint8Array(await blob.arrayBuffer()));
        await checkpoint("parse", pages);
        return NextResponse.json({ done: false, stage: "extract", cursor: 0, total: pages.chunks.length });
      }
      if (!process.env.GEMINI_API_KEY) throw new AiError("Gemini setup is required before analysis can continue.");
      const batchSize = job.stage === "extract" ? 10 : 20;
      const chunks = dbResult(await client.from("document_chunks").select("ordinal, page, body")
        .eq("document_id", doc.id).eq("company_id", doc.company_id).eq("owner_id", userId)
        .gte("ordinal", job.cursor).lt("ordinal", job.cursor + batchSize).order("ordinal"), "The saved PDF text could not be loaded.") as Chunk[];
      const cursor = job.cursor + chunks.length;
      if (job.stage === "extract") {
        if (!chunks.length) throw new RequestError("No PDF text is available for this stage.", 409);
        const items = await extractFindings(chunks, doc.kind);
        await checkpoint("extract", { items, cursor });
        return NextResponse.json({ done: false, stage: cursor === job.total ? "index" : "extract", cursor: cursor === job.total ? 0 : cursor, total: job.total });
      }
      if (chunks.length) {
        let embeddings: number[][];
        try {
          embeddings = await embed(chunks.map(chunk => chunk.body), "document");
        } catch (error) {
          if (!(error instanceof AiError)) throw error;
          await checkpoint("finalize", finalData(job.findings, "full_text", doc.kind));
          return NextResponse.json({ done: true, status: "ready", retrieval: "full_text" });
        }
        await checkpoint("index", { vectors: embeddings.map((embedding, index) => ({ ordinal: chunks[index].ordinal, embedding })), cursor });
        return NextResponse.json({ done: false, stage: "index", cursor, total: job.total });
      }
      await checkpoint("finalize", finalData(job.findings, "hybrid", doc.kind));
      return NextResponse.json({ done: true, status: "ready", retrieval: "hybrid" });
    } catch (error) {
      if (error instanceof DocumentError && error.kind === "ocr") {
        await checkpoint("ocr", {});
        return NextResponse.json({ done: true, status: "ocr_required" });
      }
      const safe = error instanceof AiError || error instanceof DocumentError || error instanceof RequestError ? error.message : "Processing stopped. Resume to retry this step.";
      await checkpoint("fail", { message: safe }).catch(() => {});
      throw error instanceof DocumentError ? new RequestError(safe, 422) : error;
    }
  } catch (error) {
    return apiError(error);
  }
}
