import { MAX_PDF_BYTES, type Chunk, type Evidence, type Finding, type Metadata } from "./domain";

export class DocumentError extends Error {
  constructor(message: string, readonly kind: "invalid" | "ocr" | "limit" = "invalid") { super(message); }
}

export function normalizeText(raw: string) {
  return raw.normalize("NFC").replace(/\u00ad/g, "").replace(/[\u200b\ufeff]/g, "").replace(/\s+/g, " ").trim();
}

export function hasPdfHeader(bytes: Uint8Array) {
  return new TextDecoder().decode(bytes.slice(0, 8)).startsWith("%PDF-");
}

export function validatePdf(bytes: Uint8Array) {
  if (bytes.length === 0 || !hasPdfHeader(bytes)) throw new DocumentError("Choose a valid PDF file.");
  if (bytes.length > MAX_PDF_BYTES) throw new DocumentError("This PDF exceeds the 10 MB limit.", "limit");
}

export function preparePages(pages: string[], graphicPages: boolean[] = []) {
  if (pages.length > 120) throw new DocumentError("This PDF exceeds the 120-page limit. Split it and upload the relevant sections.", "limit");
  const chunks: Chunk[] = [];
  const unreadable: number[] = [];
  for (const [index, raw] of pages.entries()) {
    const text = normalizeText(raw);
    const visible = text.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
    if (visible < 24) {
      unreadable.push(index + 1);
    }
    if (visible === 0 || (visible < 24 && graphicPages[index])) continue;

    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + 1400, text.length);
      if (end < text.length) {
        const boundary = text.lastIndexOf(" ", end);
        if (boundary > start + 1000) end = boundary;
      }
      chunks.push({ ordinal: chunks.length, page: index + 1, body: text.slice(start, end).trim() });
      if (end === text.length) break;
      const overlap = text.indexOf(" ", end - 180);
      start = overlap >= 0 && overlap < end ? overlap + 1 : end;
    }
    if (chunks.length > 480) throw new DocumentError("This PDF contains too much text for one upload. Split it into shorter sections.", "limit");
  }
  const readable = pages.length - unreadable.length;
  if (readable === 0) {
    if (graphicPages.some(Boolean)) throw new DocumentError("OCR is needed for this PDF. Upload a searchable copy.", "ocr");
    throw new DocumentError("This PDF contains too little readable text. Check that it has the expected content.");
  }
  return { pages: pages.length, unreadable, chunks };
}

export function verifyEvidence(evidence: Evidence, chunks: Pick<Chunk, "page" | "body">[]): Evidence | null {
  const quote = normalizeText(evidence.quote);
  if (quote.length < 12) return null;
  for (const chunk of chunks) {
    if (chunk.page !== evidence.page) continue;
    const body = normalizeText(chunk.body);
    const exact = body.indexOf(quote);
    if (exact !== -1) return { page: chunk.page, quote: body.slice(exact, exact + quote.length) };
  }
  return null;
}

export function groundedFindings(findings: Finding[], chunks: Chunk[], kind: "tender" | "company") {
  return findings.flatMap(finding => {
    if ((kind === "company") !== (finding.type === "fact")) return [];
    const evidence = verifyEvidence(finding.evidence, chunks);
    return evidence ? [{ ...finding, evidence }] : [];
  });
}

const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const otherTimeZone = /^(?:[.,;(]\s*)?(?:UTC\b|GMT\b|[ECMP][SD]T\b|CET\b|CEST\b|BST\b|[+-]\d{2}(?::?\d{2})?\b)/i;

export function deadlineFromSource(value: string, quote: string) {
  const cleaned = normalizeText(value);
  const source = normalizeText(quote);
  if (!source.includes(cleaned)) return null;
  const dateStart = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})\b/) ??
    cleaned.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/) ??
    cleaned.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})\b/);
  if (!dateStart) return null;
  const iso = dateStart[1].length === 4;
  const year = Number(iso ? dateStart[1] : dateStart[3]);
  const day = Number(iso ? dateStart[3] : dateStart[1]);
  const monthText = dateStart[2].toLowerCase();
  const month = /^\d+$/.test(monthText) ? Number(monthText) :
    months.findIndex(name => monthText === name || monthText === name.slice(0, 3) || (name === "september" && monthText === "sept")) + 1;
  // An extracted value can stop at the date (or before PM) even when the
  // citation gives a precise cutoff. Never silently extend it to end of day.
  const date = dateStart[0];
  const position = source.indexOf(date);
  if (position !== source.lastIndexOf(date) || /\d/.test(source[position - 1] ?? "") ||
      /\d/.test(source[position + date.length] ?? "")) return null;
  const rest = source.slice(position + date.length).trim().replace(/^,\s*/, "");
  const tail = cleaned.slice(date.length).trim().replace(/^,\s*/, "");
  const clock = rest.match(/^(?:at\s+)?(\d{1,2})(?:([:.])(\d{2})(?::(\d{2}))?)?\s*(am|pm)?\s*(?:IST)?(?=$|[.,;)])/i);
  if (clock) {
    if (!clock[0].startsWith(tail) || ((!clock[2] || clock[2] === ".") && !clock[5]) ||
        otherTimeZone.test(rest.slice(clock[0].length).trim())) return null;
  } else {
    // If a clock appears elsewhere in the citation we cannot safely assign
    // the date-only default. Leave the deadline for manual review.
    const surrounding = source.slice(0, position) + " " + rest;
    if ((tail && tail.toUpperCase() !== "IST") || /^(?:at\s+\d|\d{1,2}[:.])/i.test(rest) ||
        otherTimeZone.test(rest) || /\b(?:noon|midnight)\b|\b\d{1,2}(?:[:.]\d{2}|\s*(?:am|pm)\b)/i.test(surrounding)) return null;
  }
  let hour = clock ? Number(clock[1]) : 23;
  const minute = clock ? Number(clock[3] ?? 0) : 59;
  const second = clock ? Number(clock[4] ?? 0) : 59;
  const meridiem = clock?.[5]?.toLowerCase();
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (meridiem === "pm" ? 12 : 0);
  }
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) return null;
  const local = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (local.getUTCDate() !== day) return null;
  return new Date(local.getTime() - 330 * 60000).toISOString();
}

export function tenderMetadata(findings: Finding[]) {
  const metadata: Metadata = {};
  for (const finding of findings.filter(item => item.type === "metadata")) {
    const items = metadata[finding.category] ??= [];
    if (!items.some(item => normalizeText(item.value).toLowerCase() === normalizeText(finding.value).toLowerCase() &&
        (finding.category !== "deadline" || (item.evidence.page === finding.evidence.page && item.evidence.quote === finding.evidence.quote)))) {
      items.push({ label: finding.label, value: finding.value, evidence: finding.evidence });
    }
  }
  const single = (key: string) => metadata[key]?.length === 1 ? metadata[key][0].value : null;
  const deadlines = new Set(metadata.deadline?.map(item => deadlineFromSource(item.value, item.evidence.quote)));
  const deadline = deadlines.size === 1 ? Array.from(deadlines)[0] : null;
  return { metadata, title: single("title"), reference: single("reference"), issuer: single("issuer"), deadline };
}
