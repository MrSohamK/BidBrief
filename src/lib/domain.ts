import { z } from "zod";

export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const BUCKET = "bidbrief-pdfs";
export const categories = ["GST certificate", "Udyam registration", "Incorporation", "Financial statement", "Work order", "Experience certificate", "ISO certificate", "Other"] as const;
export const profileFields = [
  ["businessType", "Business type", "Private limited, partnership…"],
  ["industry", "Industry", "Engineering, IT services…"],
  ["address", "Registered address", "Street, city, state and PIN code"],
  ["gst", "GST information", "GSTIN and registration details"],
  ["udyam", "Udyam / MSME details", "Udyam number and classification"],
  ["incorporation", "Incorporation information", "CIN, date and place of incorporation"],
  ["turnover", "Turnover by financial year", "One financial year and INR amount per line"],
  ["experience", "Past projects and work orders", "Project, client, scope and completion date"],
  ["capabilities", "Technical capabilities", "Services, equipment and team qualifications"],
  ["certifications", "Certifications", "Certificate, issuer and validity"],
  ["registration", "Other registrations", "Registration name, number and validity"],
] as const;

export const requirementCategories = ["turnover", "experience", "technical", "certification", "registration", "mandatory_document", "emd", "fee", "disqualification", "other"] as const;
export const factCategories = [...requirementCategories, "identity", "incorporation"] as const;
export const metadataKeys = ["title", "reference", "issuer", "value", "deadline", "emd", "fee", "date"] as const;
export const results = ["MEETS", "DOES NOT MEET", "NEEDS VERIFICATION", "NOT PROVIDED"] as const;
export const evidenceSchema = z.object({ page: z.number().int().min(1).max(120), quote: z.string().min(12).max(650) });
export const qualifiersSchema = z.object({
  amount: z.number().nonnegative().max(1e13).nullable(),
  fiscalYear: z.string().regex(/^\d{4}-\d{2}$/).nullable(),
  count: z.number().int().nonnegative().max(100000).nullable(),
  scope: z.string().max(150).nullable(),
  period: z.string().max(120).nullable(),
  identifier: z.string().max(120).nullable(),
  complete: z.boolean(),
});
export const emptyQualifiers: z.infer<typeof qualifiersSchema> = {
  amount: null, fiscalYear: null, count: null, scope: null, period: null, identifier: null, complete: false,
};
export const findingSchema = z.object({
  type: z.enum(["metadata", "requirement", "fact"]),
  category: z.string().max(40),
  label: z.string().min(2).max(140),
  value: z.string().min(1).max(650),
  rule: z.enum(["annual_turnover_min", "completed_projects_min", "exact_identifier", "review"]),
  qualifiers: qualifiersSchema,
  evidence: evidenceSchema,
});

export type Evidence = z.infer<typeof evidenceSchema>;
export type Finding = z.infer<typeof findingSchema>;
export type Qualifiers = z.infer<typeof qualifiersSchema>;
export type Result = (typeof results)[number];
export type Metadata = Record<string, { label: string; value: string; evidence: Evidence }[]>;
export type Company = { id: string; name: string; details: Record<string, string>; evidence_revision: number; updated_at: string };
export type Document = {
  id: string; company_id: string; kind: "company" | "tender"; category: string; filename: string; storage_path: string;
  status: "queued" | "processing" | "ready" | "failed" | "ocr_required"; page_count: number | null;
  unreadable_pages: number[]; created_at: string; updated_at: string;
};
export type Job = {
  document_id: string; stage: "parse" | "extract" | "index" | "done"; cursor: number; total: number;
  findings: Finding[]; retrieval: "hybrid" | "full_text"; lease_id: string | null; lease_until: string | null; error: string | null;
};
export type Tender = {
  id: string; document_id: string; company_id: string; title: string; reference_number: string | null; issuer: string | null;
  deadline: string | null; metadata: Metadata; match_revision: number | null; checked_at: string | null; created_at: string;
};
export type Fact = {
  id: string; document_id: string; category: string; label: string; value: string; evidence: Evidence;
  facts: Qualifiers; verification: "pending" | "verified" | "rejected"; created_at: string;
};
export type Requirement = {
  id: string; category: string; title: string; description: string; evidence: Evidence;
  rule: Qualifiers & { kind: Finding["rule"] };
};
export type CompanyEvidence = Evidence & { id: string; document_id: string; document_name: string; label: string; value: string; verification: Fact["verification"] };
export type Match = { requirement_id: string; result: Result; explanation: string; next_action: string; company_evidence: CompanyEvidence[] };
export type ChatMessage = { id: number; question: string; answer: string; citations: Evidence[]; retrieval: "hybrid" | "full_text"; created_at: string };
export type Chunk = { ordinal: number; page: number; body: string };

export function formatDate(value: string | null, time = false) {
  if (!value) return "Unavailable";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", ...(time ? { timeStyle: "short" } : {}), timeZone: "Asia/Kolkata" }).format(new Date(value));
}

export function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
}
