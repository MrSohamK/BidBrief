"use client";

import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { ClipboardList, Plus, Search } from "lucide-react";
import { Empty, Notice, PageTitle, Status, statusLabels } from "@/components/ui";
import { useGuest, useGuestState } from "../guest-context";
import { formatDate, type Document, type Tender } from "@/lib/domain";

export function TendersView({ configured, tenders: savedTenders, documents: savedDocuments, error, params: savedParams }: {
  configured: boolean; tenders: Tender[]; documents: Document[]; error: boolean; params: { q?: string; status?: string };
}) {
  const guest = useGuest();
  const [guestFilter, setGuestFilter] = useState({ q: "", status: "" });
  const params = guest ? guestFilter : savedParams;
  function filterGuest(event: React.FormEvent<HTMLFormElement>) {
    if (!guest) return;
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setGuestFilter({ q: String(form.get("q") ?? ""), status: String(form.get("status") ?? "") });
  }
  const { records } = useGuestState();
  const items = Object.values(records).reverse();
  const client = configured || Boolean(guest);
  const tenders = guest ? items.flatMap(item => item.tender ? [item.tender] : []) : savedTenders;
  const documents = guest ? items.map(item => item.doc) : savedDocuments;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const status = typeof params.status === "string" && Object.hasOwn(statusLabels, params.status) ? params.status : "";
  const index = new Map(documents.map(doc => [doc.id, doc]));
  const filtered = tenders.filter(tender => (!status || index.get(tender.document_id)?.status === status) &&
    [tender.title, tender.reference_number, tender.issuer, index.get(tender.document_id)?.filename].some(value => value?.toLowerCase().includes(query.toLowerCase())));
  return <>
    <PageTitle kicker="TENDERS" title="Tender library" description="Find uploaded tenders, review deadlines, and track analysis."
      action={<Link className="button button-primary" href="/tenders/new"><Plus size={17}/> Upload tender</Link>}/>
    {!client && <Notice tone="info">Connect Supabase to use the tender library. <Link href="/help">View setup guide</Link>.</Notice>}
    {error && <Notice tone="error">Tender records could not be loaded. Refresh to try again.</Notice>}
    <section className="card panel">
      <Form className="filter-bar" action="/tenders" onSubmit={filterGuest} key={`${query}/${status}`}>
        <label className="search-field"><Search size={18}/><input type="search" name="q" placeholder="Search tenders by name, reference, or issuer" defaultValue={query} maxLength={120} aria-label="Search tenders"/></label>
        <select name="status" defaultValue={status} aria-label="Filter by status"><option value="">All statuses</option>{Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>
        <button className="button button-outline">Filter</button>{(query || status) && (guest
          ? <button type="button" className="text-link" onClick={() => setGuestFilter({ q: "", status: "" })}>Clear filters</button>
          : <Link className="text-link" href="/tenders">Clear filters</Link>)}
      </Form>
      {filtered.length ? <div className="table-scroll"><table><thead><tr><th>Tender</th><th>Reference</th><th>Submission deadline</th><th>Status</th></tr></thead>
        <tbody>{filtered.map(tender => <tr key={tender.id}><td><Link className="table-title" href={`/tenders/${tender.id}`}>{tender.title}</Link><small>{tender.issuer ?? "Tender PDF"}</small></td>
          <td>{tender.reference_number ?? "—"}</td><td>{tender.deadline ? formatDate(tender.deadline) : "—"}</td><td>{index.has(tender.document_id) && <Status status={index.get(tender.document_id)!.status}/>}</td></tr>)}</tbody></table></div>
        : <Empty icon={ClipboardList} title={query || status ? "No matching tenders" : "No tenders yet"} description={query || status ? "Try a different search or clear the status filter." : "Upload a tender PDF to start extracting dates and requirements."}
          action={!(query || status) && <Link className="button button-outline button-small" href="/tenders/new"><Plus size={16}/> Upload a tender</Link>}/>}
    </section>
  </>;
}
