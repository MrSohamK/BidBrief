import Link from "next/link";
import { FileText, FolderOpen, Plus } from "lucide-react";
import { UploadForm } from "@/components/document-controls";
import { DateLabel, Empty, Notice, PageTitle, Status } from "@/components/ui";
import { workspace, workspaceLists } from "@/lib/workspace";

export default async function Documents({ searchParams }: { searchParams: Promise<{ upload?: string }> }) {
  const [{ client, company }, { documents, error }, query] = await Promise.all([workspace(), workspaceLists(), searchParams]);
  const items = documents.filter(doc => doc.kind === "company");
  const facts = client && company ? await client.from("company_facts").select("document_id, verification")
    .eq("company_id", company.id).range(0, 999) : null;
  return <>
    <PageTitle kicker="COMPANY" title="Documents" description="Upload and verify evidence for company qualifications."
      action={<Link className="button button-primary" href={query.upload ? "/documents" : "/documents?upload=1"}>{!query.upload && <Plus size={17}/>} {query.upload ? "Close upload" : "Upload document"}</Link>}/>
    {!client && <Notice tone="info">Connect Supabase to upload documents. <Link href="/help">View setup guide</Link>.</Notice>}
    {client && !company && <Notice tone="info">Create your <Link href="/company">company profile</Link> before adding documents.</Notice>}
    {(error || facts?.error) && <Notice tone="error">Some document records could not be loaded.</Notice>}
    {query.upload && <UploadForm kind="company" enabled={Boolean(client && company)}/>}
    <section className="card panel"><div className="panel-header"><div><h2>Document library</h2><p>Company PDFs and their evidence status.</p></div><FolderOpen size={20}/></div>
      {items.length ? <div className="table-scroll"><table><thead><tr><th>Document</th><th>Category</th><th>Uploaded</th><th>Processing</th><th>Verification</th></tr></thead><tbody>
        {items.map(doc => {
          const extracted = facts?.data?.filter(fact => fact.document_id === doc.id) ?? [];
          return <tr key={doc.id}><td><Link className="table-title table-file" href={`/documents/${doc.id}`}><FileText size={17}/>{doc.filename}</Link></td><td>{doc.category}</td><td><DateLabel value={doc.created_at}/></td><td><Status status={doc.status}/></td><td>{extracted.length ? `${extracted.filter(fact => fact.verification === "verified").length} verified` : "—"}</td></tr>;
        })}
      </tbody></table></div> : <Empty icon={FolderOpen} title="No company documents" description="Add registration certificates, financial statements, or work orders to build your evidence library."
        action={!query.upload && <Link className="button button-outline button-small" href="/documents?upload=1"><Plus size={16}/> Upload a document</Link>}/>}
    </section>
  </>;
}
