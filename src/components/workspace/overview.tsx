"use client";

import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, CircleCheck, ClipboardCheck, FileStack, FileText, FolderPlus, ListChecks, TriangleAlert, Upload } from "lucide-react";
import { Empty, Notice, PageTitle, SectionLink, Status } from "@/components/ui";
import { useGuest, useGuestState } from "../guest-context";
import { formatDate, type Company, type Document, type Tender } from "@/lib/domain";

export function OverviewView({ configured, company: savedCompany, tenders: savedTenders, documents: savedDocuments, error, meets: savedMeets, matchLoadError, now }: {
  configured: boolean; company: Company | null; tenders: Tender[]; documents: Document[];
  error: boolean; meets: number; matchLoadError: boolean; now: number;
}) {
  const guest = useGuest();
  const { company: guestCompany, records } = useGuestState();
  const items = Object.values(records).reverse();
  const client = configured || Boolean(guest);
  const company = guest ? guestCompany : savedCompany;
  const tenders = guest ? items.flatMap(item => item.tender ? [item.tender] : []) : savedTenders;
  const documents = guest ? items.map(item => item.doc) : savedDocuments;
  const docIndex = new Map(documents.map(doc => [doc.id, doc]));
  const ready = tenders.filter(tender => docIndex.get(tender.document_id)?.status === "ready");
  const meets = guest ? ready.filter(tender => {
    const { matches } = records[tender.document_id];
    return tender.checked_at && tender.match_revision === company?.evidence_revision &&
      matches.length && matches.every(match => match.result === "MEETS");
  }).length : savedMeets;
  const stats = [
    { label: "Total tenders", value: tenders.length, icon: FileStack, tone: "blue", description: "In your workspace" },
    { label: "Analysed tenders", value: ready.length, icon: ClipboardCheck, tone: "violet", description: "PDF analysis complete" },
    { label: "Meeting requirements", value: meets, icon: CircleCheck, tone: "green", description: "Across assessed requirements" },
    { label: "Needs attention", value: tenders.length - meets, icon: TriangleAlert, tone: "amber", description: "Awaiting analysis or review" },
  ];
  const upcoming = tenders.filter(tender => tender.deadline && Date.parse(tender.deadline) > now)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!)).slice(0, 4);
  const activity = documents.map(doc => ({ id: doc.id, title: doc.filename, at: doc.updated_at, status: doc.status }))
    .concat(company ? [{ id: company.id, title: "Company profile updated", at: company.updated_at, status: "ready" }] : [])
    .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const canRead = Boolean(client && !error);

  return <>
    <PageTitle kicker="TENDER WORKSPACE" title="Dashboard" description="Track tenders, review requirements, and prepare your next bid."/>
    {!client && <Notice tone="info"><strong>Workspace setup required.</strong> Connect Supabase to start saving tenders and company documents. <Link href="/help">View setup guide <ArrowRight size={13}/></Link></Notice>}
    {error && <Notice tone="error">Tender data could not be loaded. Refresh the workspace to try again.</Notice>}
    {matchLoadError && <Notice tone="error">Some readiness comparisons could not be loaded.</Notice>}
    <section className="dashboard-hero" aria-labelledby="hero-title">
      <div className="hero-content"><span className="hero-tag"><ListChecks size={15}/> BID READINESS</span>
        <h2 id="hero-title">Get ready for your next bid.</h2>
        <p>Turn tender PDFs into clear requirements, then check them against your company’s evidence.</p>
        <div className="hero-actions"><Link className="button button-white" href="/tenders/new"><Upload size={16}/> Upload tender</Link>
          <Link className="button button-ghost-light" href={client && !company ? "/company" : "/documents?upload=1"}>{client && !company ? "Create company profile" : "Add company documents"} <ArrowRight size={16}/></Link></div>
      </div>
      <div className="hero-art" aria-hidden="true"><div className="hero-grid"/><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-paper hero-paper-back"/><div className="hero-paper hero-paper-front"><div className="paper-top"><FileText size={25}/><i/></div><div className="paper-line paper-line-title"/><div className="paper-item"><div/><i/></div><div className="paper-item"><div/><i/></div><div className="paper-item"><div/><i/></div></div><span className="hero-check"><CircleCheck size={25}/></span></div>
    </section>

    <div className="metrics">{stats.map(({ label, value, description, icon: Icon, tone }, index) => <article className="metric card" key={label}>
      <div className={`metric-icon metric-${tone}`}><Icon size={19}/></div><div className="metric-label">{label}</div>
      <strong className="metric-value">{canRead && (!matchLoadError || index < 2) ? value : "—"}</strong><p>{description}</p>
    </article>)}</div>

    <div className="dashboard-grid">
      <section className="card panel recent-tenders">
        <div className="panel-header"><div><h2>Recent tenders</h2><p>Your latest uploads and analysis status.</p></div><SectionLink href="/tenders">View tenders</SectionLink></div>
        {tenders.length ? <div className="table-scroll"><table><thead><tr><th>Tender</th><th>Deadline</th><th>Status</th></tr></thead><tbody>
          {tenders.slice(0, 5).map(tender => <tr key={tender.id}><td><Link className="table-title" href={`/tenders/${tender.id}`}>{tender.title}</Link><small>{tender.issuer ?? tender.reference_number ?? "Tender PDF"}</small></td><td>{tender.deadline ? formatDate(tender.deadline) : "—"}</td><td>{docIndex.has(tender.document_id) && <Status status={docIndex.get(tender.document_id)!.status}/>}</td></tr>)}
        </tbody></table></div> : <Empty icon={ClipboardCheck} title="No tenders to display" description="Upload a tender PDF to extract requirements, dates, and submission details." action={<Link href="/tenders/new" className="button button-outline button-small"><Upload size={15}/> Upload a tender</Link>}/>}
      </section>
      <section className="card panel deadlines">
        <div className="panel-header"><div><h2>Upcoming deadlines</h2><p>Submission dates from your tenders.</p></div><CalendarDays size={19}/></div>
        {upcoming.length ? <ul className="plain-list">{upcoming.map(tender => <li key={tender.id}><Link href={`/tenders/${tender.id}`}><strong>{tender.title}</strong><span>{formatDate(tender.deadline)}</span></Link></li>)}</ul>
          : <Empty icon={CalendarDays} title="No upcoming deadlines" description="Submission dates will appear here once available."/>}
      </section>
      <section className="card panel"><div className="panel-header"><div><h2>Recent activity</h2><p>Updates from your workspace.</p></div></div>
        {activity.length ? <ul className="plain-list">{activity.map(item => <li key={item.id}><div><strong>{item.title}</strong><span>{formatDate(item.at)}</span></div></li>)}</ul>
          : <Empty icon={FileText} title="No activity yet" description="Document uploads and profile updates will appear here."/>}
      </section>
      <section className="card panel"><div className="panel-header"><div><h2>Quick actions</h2><p>Prepare your workspace for a bid.</p></div></div>
        <div className="quick-actions"><Link href="/company"><Building2 size={18}/> Company profile <ArrowRight size={16}/></Link><Link href="/documents?upload=1"><FolderPlus size={18}/> Upload company documents <ArrowRight size={16}/></Link></div>
      </section>
    </div>
  </>;
}
