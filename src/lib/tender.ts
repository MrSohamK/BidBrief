import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { workspace } from "./workspace";
import type { Document, Job, Match, Requirement, Tender } from "./domain";

export async function tenderContext(id: string) {
  const context = await workspace();
  if (!context.client || !context.company || !z.uuid().safeParse(id).success) notFound();
  const { client, company } = context;
  const result = await client.from("tenders").select("*").eq("company_id", company.id).eq("id", id).maybeSingle();
  if (result.error) throw new Error("The tender could not be loaded.");
  const tender = result.data as Tender | null;
  if (!tender) notFound();
  const [document, job] = await Promise.all([
    client.from("documents").select("*").eq("id", tender.document_id).eq("company_id", company.id).single(),
    client.from("processing_jobs").select("document_id, stage, cursor, total, retrieval, error").eq("document_id", tender.document_id).maybeSingle(),
  ]);
  if (document.error) throw new Error("The tender PDF could not be loaded.");
  return { client, company, tender, doc: document.data as Document, job: job.data as Job | null, jobError: Boolean(job.error) };
}

export async function tenderRequirements(context: Awaited<ReturnType<typeof tenderContext>>) {
  const { client, tender, company } = context;
  const requirements: Requirement[] = [];
  const matches: Match[] = [];
  const size = 500;
  for (let offset = 0;; offset += size) {
    const batch = await client.from("tender_requirements").select("*").eq("tender_id", tender.id)
      .eq("company_id", company.id).order("id").range(offset, offset + size - 1);
    if (batch.error || !batch.data) throw new Error("Tender requirements could not be loaded.");
    requirements.push(...batch.data as Requirement[]);
    if (batch.data.length < size) break;
  }
  const current = Boolean(tender.checked_at && tender.match_revision === company.evidence_revision);
  if (current) {
    for (let offset = 0;; offset += size) {
      const batch = await client.from("requirement_matches").select("*").eq("tender_id", tender.id)
        .eq("company_id", company.id).order("requirement_id").range(offset, offset + size - 1);
      if (batch.error || !batch.data) throw new Error("Readiness results could not be loaded.");
      matches.push(...batch.data as Match[]);
      if (batch.data.length < size) break;
    }
  }
  return { requirements: requirements.sort((a, b) => a.evidence.page - b.evidence.page || a.title.localeCompare(b.title)), matches, current };
}
