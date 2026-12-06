"use client";

import Link from "next/link";
import { ArrowLeft, FileText, Replace } from "lucide-react";
import { DocumentButtons, ProcessControls, UploadForm } from "@/components/document-controls";
import { FactControls } from "@/components/fact-controls";
import { Empty, Notice, PageTitle, Source, Status } from "@/components/ui";
import { useGuest, useGuestState } from "../guest-context";
import { formatDate, type Document, type Fact, type Job } from "@/lib/domain";

export function DocumentView({ id, query, aiReady, data }: {
  id: string; query: { replace?: string; cleanup?: string }; aiReady: boolean;
  data?: { doc: Document; job: Job | null; facts: Fact[]; error: boolean };
}) {
  const guest = useGuest();
  const { records } = useGuestState();
  const record = records[id];
  const current = guest && record?.doc.kind === "company" ? { ...record, error: false } : data;
  if (!current) return <Empty title="Document unavailable" description="This PDF is no longer in the guest workspace."
    action={<Link className="text-link" href="/documents">View documents</Link>}/>;
  const { doc, job, facts, error } = current;
  return <>
    <Link href="/documents" className="text-link back-link"><ArrowLeft size={16}/> Documents</Link>
    <PageTitle kicker={doc.category.toUpperCase()} title={doc.filename} description={`Uploaded ${formatDate(doc.created_at)}`}
      action={<Link className="button button-outline" href={query.replace ? `/documents/${id}` : `/documents/${id}?replace=1`}><Replace size={17}/> {query.replace ? "Cancel replacement" : "Replace PDF"}</Link>}/>
    <div className="document-meta"><Status status={doc.status}/><DocumentButtons doc={doc} back="/documents"/></div>
    {query.cleanup && <Notice tone="error">The new document was saved. The previous PDF needs to be removed from private storage by the project owner.</Notice>}
    {query.replace && <><Notice>Replacing this PDF removes the old extracted facts and their verification history.</Notice><UploadForm kind="company" replace={id} initialCategory={doc.category} enabled/></>}
    {doc.status === "ocr_required" && <Notice>OCR is needed for this scanned PDF. Replace it with a searchable copy.</Notice>}
    {!!doc.unreadable_pages.length && <Notice>Some pages contain little readable text: {doc.unreadable_pages.join(", ")}. Review those pages in the original PDF.</Notice>}
    <ProcessControls doc={doc} job={job} aiReady={aiReady}/>
    {error && <Notice tone="error">Some document details could not be loaded.</Notice>}
    <section className="card panel"><div className="panel-header"><div><h2>Extracted company facts</h2><p>Confirm each fact against the original page before it counts as verified evidence.</p></div></div>
      {facts.length ? <div className="fact-list">{facts.map(fact => <article key={fact.id}><div><h3>{fact.label}</h3><p>{fact.value}</p><Source evidence={fact.evidence}/></div><FactControls id={fact.id} verification={fact.verification}/></article>)}</div>
        : <Empty icon={FileText} title="No extracted facts" description={doc.status === "ready" ? "Analysis found no facts with a usable source excerpt. Review the PDF or upload a clearer file." : "Facts will appear here after the PDF is analysed."}/>}
    </section>
  </>;
}
