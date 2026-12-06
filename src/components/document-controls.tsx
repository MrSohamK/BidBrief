"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { ArrowUpFromLine, ExternalLink, FileText, FileUp, LoaderCircle, Sparkles, Trash2, Upload } from "lucide-react";
import { supabaseKey, supabaseUrl } from "@/lib/config";
import { BUCKET, categories, MAX_PDF_BYTES, type Document, type Job } from "@/lib/domain";
import { hasPdfHeader } from "@/lib/documents";
import { Notice } from "./ui";
import { post } from "@/lib/api-client";
import { useGuest } from "./guest-context";

export function UploadForm({ kind, replace, initialCategory, enabled }: {
  kind: "tender" | "company"; replace?: string; initialCategory?: string; enabled: boolean;
}) {
  const router = useRouter();
  const guest = useGuest();
  const picker = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState(initialCategory ?? categories[0]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const registered = useRef<{ file: File; id: string } | null>(null);

  function pick(picked?: File) {
    setError("");
    if (!picked) return;
    setFile(null);
    if (!/\.pdf$/i.test(picked.name) || (picked.type && picked.type !== "application/pdf")) {
      setError("Choose a PDF file.");
      return;
    }
    if (!picked.size || picked.size > MAX_PDF_BYTES || picked.name.length > 200) {
      setError("Use a non-empty PDF under 10 MB with a filename under 200 characters.");
      return;
    }
    setFile(picked);
  }

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !enabled || busy) return;
    setError("");
    setBusy("Checking file…");
    try {
      const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      if (!hasPdfHeader(header)) throw new Error("This file does not have a valid PDF header.");
      if (guest) {
        const id = guest.register(file, kind, kind === "tender" ? "Tender" : category, replace);
        router.push(kind === "tender" ? `/tenders/${id}` : `/documents/${id}`);
        return;
      }
      const client = createBrowserClient(supabaseUrl, supabaseKey);
      const { data } = await client.auth.getClaims();
      if (!data?.claims.sub) throw new Error("Your session has expired. Sign in and try again.");
      let id = registered.current?.file === file ? registered.current.id : null;
      if (!id) {
        id = crypto.randomUUID();
        setBusy("Uploading PDF…");
        const path = `${data.claims.sub}/${id}.pdf`;
        const { error: storageError } = await client.storage.from(BUCKET).upload(path, file, { contentType: "application/pdf", upsert: false });
        if (storageError) throw new Error("The PDF could not be uploaded to private storage. Check your session, storage settings, and file size.");
        registered.current = { file, id };
      }
      setBusy("Saving document…");
      const result = await post<{ id: string; tender: string | null; cleanupPending?: boolean }>("documents",
        { action: "register", id, kind, category: kind === "tender" ? "Tender" : category, filename: file.name, size: file.size, replace: replace ?? null });
      const next = kind === "tender" ? `/tenders/${result.tender}` : `/documents/${result.id}`;
      router.push(next + (result.cleanupPending ? "?cleanup=1" : ""));
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Try the upload again.");
    } finally {
      setBusy("");
    }
  }

  return <form className="card form-card stack-form" onSubmit={upload}>
    <div className="form-heading"><span className="metric-icon metric-blue"><FileUp size={20}/></span><div><h2>{replace ? "Replace company PDF" : kind === "tender" ? "Tender PDF" : "Company PDF"}</h2><p>Use a searchable PDF up to 10 MB and 120 pages.</p></div></div>
    {kind === "company" && <label>Document category<select value={category} onChange={event => setCategory(event.target.value)} disabled={!enabled || !!busy}>{categories.map(item => <option key={item}>{item}</option>)}</select></label>}
    <input type="file" accept="application/pdf,.pdf" aria-label="Choose PDF" ref={picker} className="visually-hidden" onChange={event => pick(event.target.files?.[0])} disabled={!enabled || !!busy}/>
    <button type="button" className="dropzone" disabled={!enabled || !!busy} onClick={() => picker.current?.click()} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (enabled && !busy) pick(event.dataTransfer.files[0]); }}>
      <span className="empty-icon">{file ? <FileText size={24}/> : <ArrowUpFromLine size={24}/>}</span><strong>{file?.name ?? "Choose a PDF or drop it here"}</strong>
      <span>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · Click to change` : "PDF files only · Maximum 10 MB"}</span>
    </button>
    <Notice>Use public tenders and fictional company documents during development. Google may use content sent to unpaid Gemini services to improve its products.</Notice>
    {error && <Notice tone="error">{error}</Notice>}
    <div className="form-footer"><button className="button button-primary" disabled={!file || !enabled || !!busy}><Upload size={16}/>{busy || (replace ? "Replace document" : "Upload PDF")}</button></div>
  </form>;
}

type Progress = { done?: boolean; busy?: boolean; status?: string; stage?: Job["stage"]; cursor?: number; total?: number; retrieval?: Job["retrieval"] };

export function ProcessControls({ doc, job, aiReady }: { doc: Document; job: Job | null; aiReady: boolean }) {
  const router = useRouter();
  const guest = useGuest();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<Progress | null>(null);
  if (doc.status === "ready" || doc.status === "ocr_required") return null;
  const stage = progress?.stage ?? job?.stage ?? "parse";
  const cursor = progress?.cursor ?? job?.cursor ?? 0;
  const total = progress?.total ?? job?.total ?? 0;
  const message = stage === "parse" ? "Reading and separating PDF pages" : stage === "extract" ? "Extracting evidence-backed information" : "Building the search index";
  const percent = stage === "parse" ? 3 : stage === "extract" ? 10 + Math.floor(68 * cursor / Math.max(total, 1)) : 78 + Math.floor(20 * cursor / Math.max(total, 1));

  async function run() {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      for (;;) {
        const step: Progress = guest ? await guest.process(doc.id) : await post<Progress>("process", { id: doc.id });
        if (step.busy) {
          setError("This document is being processed in another request. Wait a moment, then resume if needed.");
          break;
        }
        setProgress(step);
        if (step.done) break;
        await new Promise(resolve => setTimeout(resolve, 350));
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Processing stopped. Resume to continue.");
    } finally {
      setWorking(false);
      if (!guest) router.refresh();
    }
  }

  return <section className="card form-card process-card">
    <div className="form-heading"><div className="metric-icon metric-violet"><Sparkles size={19}/></div><div><h2>Analyse this document</h2><p>{message}. {guest ? "Completed batches stay available in this tab." : "Completed batches are saved as processing advances."}</p></div></div>
    {(working || stage !== "parse") && <div className="progress-wrap" aria-live="polite"><progress aria-label="Document processing progress" max={100} value={percent}/><span>{percent}%</span></div>}
    {!aiReady && <Notice tone="info">Gemini setup is required for extraction. <Link href="/help">View setup guide</Link>.</Notice>}
    {(error || (job?.error && !working)) && <Notice tone="error">{error || job?.error}</Notice>}
    <button type="button" className="button button-primary" onClick={run} disabled={working || !aiReady}>{working ? <LoaderCircle className="spinner" size={17}/> : <Sparkles size={16}/>}
      {working ? "Processing…" : doc.status === "queued" ? "Start analysis" : "Resume analysis"}</button>
  </section>;
}

export function DocumentButtons({ doc, back }: { doc: Document; back: string }) {
  const router = useRouter();
  const guest = useGuest();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function open() {
    setBusy("open");
    setError("");
    try {
      if (guest) { guest.open(doc.id); return; }
      const { url } = await post<{ url: string }>("documents", { action: "open", id: doc.id });
      const destination = new URL(url);
      const expected = new URL(supabaseUrl);
      if (destination.origin !== expected.origin) throw new Error("The PDF link could not be verified.");
      window.location.assign(url);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not open the PDF.");
    } finally {
      setBusy("");
    }
  }
  async function remove() {
    if (!window.confirm("Delete this PDF and its extracted data?")) return;
    setBusy("delete");
    setError("");
    try {
      if (guest) guest.remove(doc.id);
      else await post("documents", { action: "delete", id: doc.id });
      router.push(back);
      if (!guest) router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not delete this PDF.");
    } finally {
      setBusy("");
    }
  }
  return <div className="document-buttons"><div className="button-row"><button className="button button-outline button-small" onClick={open} disabled={!!busy}><ExternalLink size={15}/>{busy === "open" ? "Opening…" : "Open original PDF"}</button>
    <button className="button button-danger button-small" onClick={remove} disabled={!!busy}><Trash2 size={15}/>{busy === "delete" ? "Deleting…" : "Delete"}</button></div>
    {error && <Notice tone="error">{error}</Notice>}</div>;
}
