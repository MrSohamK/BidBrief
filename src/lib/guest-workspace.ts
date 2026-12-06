import { finalData } from "./analysis";
import { post } from "./api-client";
import { DocumentError } from "./documents";
import { compareRequirements } from "./matching";
import { searchGuestTender } from "./guest-search";
import type { ChatMessage, Chunk, Company, Document, Fact, Finding, Job, Match, Requirement, Tender } from "./domain";

type GuestDocument = {
  doc: Document;
  file: File;
  job: Job;
  chunks: Chunk[];
  vectors: number[][];
  tender: Tender | null;
  requirements: Requirement[];
  facts: Fact[];
  matches: Match[];
  messages: ChatMessage[];
};

type GuestState = { company: Company | null; records: Record<string, GuestDocument> };
const empty: GuestState = { company: null, records: {} };

export class GuestWorkspace {
  private state = empty;
  private listeners = new Set<() => void>();
  private processing = new Set<string>();
  private objectUrls = new Set<string>();

  snapshot = () => this.state;
  serverSnapshot = () => empty;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private publish(state: GuestState) {
    this.state = state;
    this.listeners.forEach(listener => listener());
  }

  clear = () => {
    this.objectUrls.forEach(url => URL.revokeObjectURL(url));
    this.objectUrls.clear();
    this.publish(empty);
  };

  private record(id: string) {
    const record = this.state.records[id];
    if (!record) throw new Error("This PDF is no longer in the guest session.");
    return record;
  }

  private update(id: string, changes: Partial<GuestDocument>, evidenceChanged = false) {
    const record = this.state.records[id];
    if (!record) return;
    const company = this.state.company;
    this.publish({
      company: evidenceChanged && company ? { ...company, evidence_revision: company.evidence_revision + 1 } : company,
      records: { ...this.state.records, [id]: { ...record, ...changes } },
    });
  }

  saveCompany(name: string, details: Record<string, string>) {
    const company = this.state.company;
    this.publish({ ...this.state, company: {
      id: company?.id ?? crypto.randomUUID(), name, details,
      evidence_revision: (company?.evidence_revision ?? -1) + 1, updated_at: new Date().toISOString(),
    } });
  }

  register(file: File, kind: Document["kind"], category: string, replace?: string) {
    const { company, records } = this.state;
    if (!company) throw new Error("Create a company profile before uploading PDFs.");
    if (Object.values(records).filter(record => record.doc.kind === kind && record.doc.id !== replace).length >= 50) {
      throw new Error("This workspace has reached the limit of 50 PDFs of this type.");
    }
    if (replace) this.remove(replace);
    const id = crypto.randomUUID();
    const at = new Date().toISOString();
    const doc: Document = {
      id, company_id: company.id, kind, category, filename: file.name, storage_path: "",
      status: "queued", page_count: null, unreadable_pages: [], created_at: at, updated_at: at,
    };
    const job: Job = {
      document_id: id, stage: "parse", cursor: 0, total: 0, findings: [], retrieval: "full_text",
      lease_id: null, lease_until: null, error: null,
    };
    const tender: Tender | null = kind === "tender" ? {
      id, document_id: id, company_id: company.id, title: file.name, reference_number: null,
      issuer: null, deadline: null, metadata: {}, match_revision: null, checked_at: null, created_at: at,
    } : null;
    this.publish({ ...this.state, records: { ...this.state.records, [id]: {
      doc, file, job, tender, chunks: [], vectors: [], facts: [], requirements: [], matches: [], messages: [],
    } } });
    return id;
  }

  remove(id: string) {
    const { [id]: record, ...records } = this.state.records;
    if (!record) return;
    const company = this.state.company;
    this.publish({
      records, company: company && record.facts.length ? { ...company, evidence_revision: company.evidence_revision + 1 } : company,
    });
  }

  open(id: string) {
    const url = URL.createObjectURL(this.record(id).file);
    this.objectUrls.add(url);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  verify(id: string, verification: Fact["verification"]) {
    const record = Object.values(this.state.records).find(item => item.facts.some(fact => fact.id === id));
    if (!record) throw new Error("The extracted fact is no longer available.");
    this.update(record.doc.id, { facts: record.facts.map(fact => fact.id === id ? { ...fact, verification } : fact) }, true);
  }

  async process(id: string) {
    if (this.processing.has(id)) return { busy: true };
    const record = this.record(id);
    const { job, doc, file, chunks, vectors } = record;
    if (job.stage === "done") return { done: true };
    this.processing.add(id);
    const working = { ...doc, status: "processing" as const, updated_at: new Date().toISOString() };
    this.update(id, { doc: working });
    try {
      if (job.stage === "parse") {
        const { extractPdf } = await import("./pdf");
        const parsed = await extractPdf(new Uint8Array(await file.arrayBuffer()));
        const next = { ...job, stage: "extract" as const, total: parsed.chunks.length, error: null };
        this.update(id, { doc: { ...working, page_count: parsed.pages, unreadable_pages: parsed.unreadable }, job: next, chunks: parsed.chunks });
        return next;
      }
      if (job.stage === "extract") {
        const batch = chunks.slice(job.cursor, job.cursor + 10);
        const findings = [...job.findings, ...await post<Finding[]>("guest", { action: "extract", kind: doc.kind, chunks: batch })];
        const cursor = job.cursor + batch.length;
        if (cursor === chunks.length && !record.tender) return this.finish(id, findings, "full_text", []);
        const next = { ...job, findings, stage: cursor === chunks.length ? "index" as const : "extract" as const,
          cursor: cursor === chunks.length ? 0 : cursor, error: null };
        this.update(id, { job: next });
        return next;
      }
      const batch = chunks.slice(job.cursor, job.cursor + 20);
      const embedded = await post<number[][]>("guest", { action: "index", chunks: batch }).catch(() => null);
      if (!this.state.records[id]) return { done: true };
      if (!embedded) return this.finish(id, job.findings, "full_text", []);
      const indexed = [...vectors, ...embedded];
      const cursor = job.cursor + batch.length;
      if (cursor === chunks.length) return this.finish(id, job.findings, "hybrid", indexed);
      const next = { ...job, cursor, error: null };
      this.update(id, { job: next, vectors: indexed });
      return next;
    } catch (error) {
      if (error instanceof DocumentError && error.kind === "ocr") {
        this.update(id, { doc: { ...working, status: "ocr_required" }, job: { ...job, stage: "done" } });
        return { done: true };
      }
      this.update(id, { doc: { ...working, status: "failed" }, job });
      throw error;
    } finally {
      this.processing.delete(id);
    }
  }

  private finish(id: string, findings: Finding[], retrieval: Job["retrieval"], vectors: number[][]) {
    const record = this.state.records[id];
    if (!record) return { done: true };
    const { doc, tender, job } = record;
    const at = new Date().toISOString();
    const result = finalData(findings, retrieval, doc.kind);
    const extracted = "requirements" in result ? result : null;
    const facts: Fact[] = (result.facts ?? []).map(fact => ({
      ...fact, id: crypto.randomUUID(), document_id: id, verification: "pending", created_at: at,
    }));
    const requirements: Requirement[] = (extracted?.requirements ?? []).map(item => ({ ...item, id: crypto.randomUUID() }))
      .sort((a, b) => a.evidence.page - b.evidence.page || a.title.localeCompare(b.title));
    this.update(id, {
      doc: { ...doc, status: "ready", updated_at: at }, job: { ...job, stage: "done", findings: [], retrieval },
      facts, requirements, chunks: tender ? record.chunks : [], vectors,
      tender: tender ? {
        ...tender, title: extracted?.title ?? tender.title, reference_number: extracted?.reference ?? null,
        issuer: extracted?.issuer ?? null, deadline: extracted?.deadline ?? null, metadata: extracted?.metadata ?? {},
      } : null,
    }, facts.length > 0);
    return { done: true };
  }

  async ask(id: string, question: string): Promise<ChatMessage> {
    const record = this.record(id);
    if (!record.tender || record.doc.status !== "ready") throw new Error("Finish processing the tender PDF before asking questions.");
    const vector = record.vectors.length ? await post<number[]>("guest", { action: "query", question }).catch(() => null) : null;
    const chunks = searchGuestTender(record.chunks, question, record.vectors, vector);
    const answer = await post<Pick<ChatMessage, "answer" | "citations">>("guest", { action: "answer", question, chunks });
    const messages = this.record(id).messages;
    const receipt: ChatMessage = {
      ...answer, id: (messages.at(-1)?.id ?? 0) + 1, question, retrieval: vector ? "hybrid" : "full_text", created_at: new Date().toISOString(),
    };
    this.update(id, { messages: [...messages.slice(-79), receipt] });
    return receipt;
  }

  compare(id: string) {
    const record = this.record(id);
    const { company, records } = this.state;
    if (!company || !record.tender || record.doc.status !== "ready") throw new Error("Finish analysing the tender before running the comparison.");
    const evidence = Object.values(records).filter(item => item.doc.kind === "company" && item.doc.status === "ready");
    const matches = compareRequirements(record.requirements, evidence.flatMap(item => item.facts),
      Object.fromEntries(evidence.map(item => [item.doc.id, item.doc.filename])), company.details, record.doc.unreadable_pages.length > 0);
    this.update(id, { matches, tender: { ...record.tender, checked_at: new Date().toISOString(), match_revision: company.evidence_revision } });
  }
}
