import Link from "next/link";
import { ArrowLeft, ArrowRight, ClipboardList, FileCheck2, FileText, MessagesSquare } from "lucide-react";
import { DocumentButtons, ProcessControls } from "@/components/document-controls";
import { RequirementRows, ResultSummary } from "@/components/readiness";
import { CompareButton, TenderChat } from "@/components/tender-controls";
import { Empty, Notice, PageTitle, Source, Status } from "@/components/ui";
import { tenderContext, tenderRequirements } from "@/lib/tender";
import { type ChatMessage } from "@/lib/domain";

const detailFields = [["reference", "Tender reference"], ["issuer", "Issuing organisation"], ["value", "Estimated contract value"],
  ["deadline", "Submission deadline"], ["emd", "EMD amount"], ["fee", "Tender fee"], ["date", "Important dates"]] as const;

export default async function TenderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const context = await tenderContext(id);
  const { client, tender, doc, job, jobError } = context;
  const tab = query.tab === "chat" || query.tab === "readiness" ? query.tab : "overview";
  const ready = doc.status === "ready";
  const aiReady = Boolean(process.env.GEMINI_API_KEY);
  const notes = ready && tab !== "chat" ? await tenderRequirements(context) : null;
  let messages: ChatMessage[] = [];
  let chatError = false;
  if (ready && tab === "chat") {
    const session = await client.from("chat_sessions").select("id").eq("tender_id", id).maybeSingle();
    chatError = Boolean(session.error);
    if (session.data) {
      const history = await client.from("chat_messages").select("id, question, answer, citations, retrieval, created_at")
        .eq("session_id", session.data.id).order("id", { ascending: false }).limit(80);
      messages = ((history.data ?? []) as ChatMessage[]).reverse();
      chatError = Boolean(history.error);
    }
  }
  const tabs = [["overview", "Tender overview", FileText], ["chat", "Ask tender", MessagesSquare], ["readiness", "Bid readiness", ClipboardList]] as const;

  return <>
    <Link className="text-link back-link" href="/tenders"><ArrowLeft size={16}/> Tenders</Link>
    <PageTitle kicker="TENDER DETAILS" title={tender.title} description={tender.issuer || doc.filename} action={<Status status={doc.status}/>}/>
    <DocumentButtons doc={doc} back="/tenders"/>
    {jobError && <Notice tone="error">The document’s processing status could not be loaded.</Notice>}
    {doc.status === "ocr_required" && <Notice>This PDF needs OCR. Upload a searchable copy to analyse this tender.</Notice>}
    {!!doc.unreadable_pages.length && <Notice>Some pages contain little readable text: {doc.unreadable_pages.join(", ")}. Check the original PDF for additional clauses and dates.</Notice>}
    {job?.retrieval === "full_text" && <Notice tone="info">Keyword retrieval is active for this PDF because vector embeddings were unavailable.</Notice>}
    <ProcessControls doc={doc} job={job} aiReady={aiReady}/>
    <nav className="tabs" aria-label="Tender sections">{tabs.map(([key, label, Icon]) => <Link aria-current={tab === key ? "page" : undefined} key={key}
      href={key === "overview" ? `/tenders/${id}` : `/tenders/${id}?tab=${key}`} className={tab === key ? "tab-active" : ""}><Icon size={17}/>{label}</Link>)}</nav>
    {tab === "overview" && <>
      <section className="card panel"><div className="panel-header"><div><h2>Tender information</h2><p>Key details and excerpts from the source PDF.</p></div></div>
        <dl className="metadata-grid">{detailFields.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>
          {tender.metadata[key]?.length ? tender.metadata[key].map((item, index) => <details key={index}><summary>{key === "date" ? `${item.label} · ${item.value}` : item.value}</summary><Source evidence={item.evidence}/></details>)
            : ready ? "Unavailable" : "Awaiting analysis"}</dd></div>)}</dl>
      </section>
      <section className="card panel"><div className="panel-header"><div><h2>Eligibility and submission requirements</h2><p>Each extracted clause includes its original wording.</p></div></div>
        {ready && notes ? <RequirementRows requirements={notes.requirements}/> : <Empty title="Analysis pending" description="Analyse the PDF to extract requirements."/>}
      </section>
    </>}
    {tab === "chat" && <>
      {chatError && <Notice tone="error">Saved messages could not be loaded.</Notice>}
      <TenderChat tender={id} messages={messages} enabled={ready && aiReady}/>
    </>}
    {tab === "readiness" && <section className="card panel">
      <div className="panel-header"><div><h2>Bid-readiness comparison</h2><p>Review company evidence and next steps for each tender requirement.</p></div>
        {notes?.current && <Link className="button button-outline button-small" href={`/tenders/${id}/report`}>View report <ArrowRight size={16}/></Link>}</div>
      {ready && notes ? <><div className="comparison-intro">
        {tender.checked_at && !notes.current && <Notice>Company evidence has changed. Run the check again to refresh the results.</Notice>}
        <CompareButton tender={id} label={notes.current ? "Run check again" : "Run readiness check"}/>
      </div>{notes.current ? <><ResultSummary matches={notes.matches}/><RequirementRows requirements={notes.requirements} matches={notes.matches}/></>
        : <Empty icon={FileCheck2} title="Comparison pending" description="Run the readiness check after reviewing company facts in the document library."/>}</>
        : <Empty icon={FileCheck2} title="Analysis pending" description="Analyse this tender PDF before comparing its requirements."/>}
    </section>}
  </>;
}
