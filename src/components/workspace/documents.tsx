"use client";

import Link from "next/link";
import { FileText, FolderOpen, Plus } from "lucide-react";
import { UploadForm } from "@/components/document-controls";
import { DateLabel, Empty, Notice, PageTitle, Status } from "@/components/ui";
import { useGuest, useGuestState } from "../guest-context";
import type { Company, Document, Fact } from "@/lib/domain";

export function DocumentsView({ configured, company: savedCompany, documents: savedDocuments, facts: savedFacts, error, upload }: {
  configured: boolean; company: Company | null; documents: Document[]; facts: Pick<Fact, "document_id" | "verification">[];
  error: boolean; upload: boolean;
}) {
  const guest = useGuest();
  const { company: guestCompany, records } = useGuestState();
  const items = Object.values(records).reverse();
  const client = configured || Boolean(guest);
  const company = guest ? guestCompany : savedCompany;
  const documents = guest ? items.map(item => item.doc) : savedDocuments;
  const facts = guest ? items.flatMap(item => item.facts) : savedFacts;
  const companyDocuments = documents.filter(doc => doc.kind === "company");
  return <>
    <PageTitle kicker="COMPANY" title="Documents" description="Upload and verify evidence for company qualifications."
      action={<Link className="button button-primary" href={upload ? "/documents" : "/documents?upload=1"}>{!upload && <Plus size={17}/>} {upload ? "Close upload" : "Upload document"}</Link>}/>
    {!client && <Notice tone="info">Connect Supabase to upload documents. <Link href="/help">View setup guide</Link>.</Notice>}
    {client && !company && <Notice tone="info">Create your <Link href="/company">company profile</Link> before adding documents.</Notice>}
    {error && <Notice tone="error">Some document records could not be loaded.</Notice>}
    {upload && <UploadForm kind="company" enabled={Boolean(client && company)}/>}
    <section className="card panel"><div className="panel-header"><div><h2>Document library</h2><p>Company PDFs and their evidence status.</p></div><FolderOpen size={20}/></div>
      {companyDocuments.length ? <div className="table-scroll"><table><thead><tr><th>Document</th><th>Category</th><th>Uploaded</th><th>Processing</th><th>Verification</th></tr></thead><tbody>
        {companyDocuments.map(doc => {
          const extracted = facts.filter(fact => fact.document_id === doc.id);
          return <tr key={doc.id}><td><Link className="table-title table-file" href={`/documents/${doc.id}`}><FileText size={17}/>{doc.filename}</Link></td><td>{doc.category}</td><td><DateLabel value={doc.created_at}/></td><td><Status status={doc.status}/></td><td>{extracted.length ? `${extracted.filter(fact => fact.verification === "verified").length} verified` : "—"}</td></tr>;
        })}
      </tbody></table></div> : <Empty icon={FolderOpen} title="No company documents" description="Add registration certificates, financial statements, or work orders to build your evidence library."
        action={!upload && <Link className="button button-outline button-small" href="/documents?upload=1"><Plus size={16}/> Upload a document</Link>}/>}
    </section>
  </>;
}
