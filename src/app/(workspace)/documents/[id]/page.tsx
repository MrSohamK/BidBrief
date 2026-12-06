import { notFound } from "next/navigation";
import { z } from "zod";
import { DocumentView } from "@/components/workspace/document-detail";
import { workspace } from "@/lib/workspace";
import type { Document, Fact, Job } from "@/lib/domain";

export default async function DocumentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ replace?: string; cleanup?: string }> }) {
  const [{ id }, query, context] = await Promise.all([params, searchParams, workspace()]);
  if (!z.uuid().safeParse(id).success) notFound();
  const aiReady = Boolean(process.env.GEMINI_API_KEY);
  if (context.guest) return <DocumentView id={id} query={query} aiReady={aiReady}/>;
  if (!context.client || !context.company) notFound();
  const { client, company } = context;
  const [docResult, jobResult, factResult] = await Promise.all([
    client.from("documents").select("*").eq("id", id).eq("company_id", company.id).eq("kind", "company").maybeSingle(),
    client.from("processing_jobs").select("document_id, stage, cursor, total, retrieval, error").eq("document_id", id).maybeSingle(),
    client.from("company_facts").select("*").eq("company_id", company.id).eq("document_id", id).order("created_at"),
  ]);
  if (docResult.error) throw new Error("The document could not be loaded.");
  const doc = docResult.data as Document | null;
  if (!doc) notFound();
  const facts = (factResult.data ?? []) as Fact[];
  return <DocumentView id={id} query={query} aiReady={aiReady} data={{
    doc, job: jobResult.data as Job | null, facts, error: Boolean(factResult.error || jobResult.error),
  }}/>;
}
