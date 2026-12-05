import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Replace } from "lucide-react";
import { z } from "zod";
import { DocumentButtons, ProcessControls, UploadForm } from "@/components/document-controls";
import { FactControls } from "@/components/fact-controls";
import { Empty, Notice, PageTitle, Source, Status } from "@/components/ui";
import { workspace } from "@/lib/workspace";
import { formatDate, type Document, type Fact, type Job } from "@/lib/domain";

export default async function DocumentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ replace?: string; cleanup?: string }> }) {
  const [{ id }, query, context] = await Promise.all([params, searchParams, workspace()]);
  if (!z.uuid().safeParse(id).success || !context.client || !context.company) notFound();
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
  return <>
    <Link href="/documents" className="text-link back-link"><ArrowLeft size={16}/> Documents</Link>
    <PageTitle kicker={doc.category.toUpperCase()} title={doc.filename} description={`Uploaded ${formatDate(doc.created_at)}`}
      action={<Link className="button button-outline" href={query.replace ? `/documents/${id}` : `/documents/${id}?replace=1`}><Replace size={17}/> {query.replace ? "Cancel replacement" : "Replace PDF"}</Link>}/>
    <div className="document-meta"><Status status={doc.status}/><DocumentButtons doc={doc} back="/documents"/></div>
    {query.cleanup && <Notice tone="error">The new document was saved. The previous PDF needs to be removed from private storage by the project owner.</Notice>}
    {query.replace && <><Notice>Replacing this PDF removes the old extracted facts and their verification history.</Notice><UploadForm kind="company" replace={id} initialCategory={doc.category} enabled/></>}
    {doc.status === "ocr_required" && <Notice>OCR is needed for this scanned PDF. Replace it with a searchable copy.</Notice>}
    {!!doc.unreadable_pages.length && <Notice>Some pages contain little readable text: {doc.unreadable_pages.join(", ")}. Review those pages in the original PDF.</Notice>}
    <ProcessControls doc={doc} job={jobResult.data as Job | null} aiReady={Boolean(process.env.GEMINI_API_KEY)}/>
    {(factResult.error || jobResult.error) && <Notice tone="error">Some document details could not be loaded.</Notice>}
    <section className="card panel"><div className="panel-header"><div><h2>Extracted company facts</h2><p>Confirm each fact against the original page before it counts as verified evidence.</p></div></div>
      {facts.length ? <div className="fact-list">{facts.map(fact => <article key={fact.id}><div><h3>{fact.label}</h3><p>{fact.value}</p><Source evidence={fact.evidence}/></div><FactControls id={fact.id} verification={fact.verification}/></article>)}</div>
        : <Empty icon={FileText} title="No extracted facts" description={doc.status === "ready" ? "Analysis found no facts with a usable source excerpt. Review the PDF or upload a clearer file." : "Facts will appear here after the PDF is analysed."}/>}
    </section>
  </>;
}
