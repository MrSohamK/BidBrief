import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { emptyQualifiers, findingSchema, results, type Finding } from "../src/lib/domain";
import { normalizeText } from "../src/lib/documents";

export const categories = ["normal", "edge", "conflict", "retrieval", "adversarial"] as const;
export const severities = ["critical", "high", "medium"] as const;
export const dimensions = ["correctness", "retrieval", "groundedness", "citations", "completeness", "uncertainty", "classification"] as const;
export type Dimension = (typeof dimensions)[number];
const documentId = z.string().regex(/^[a-z0-9-]+$/);
const pageNumber = z.number().int().min(1).max(120);
const ref = z.object({ document: documentId, page: pageNumber, quote: z.string().min(12).max(650) });
export type Reference = z.infer<typeof ref>;
const label = findingSchema.omit({ evidence: true, qualifiers: true }).extend({
  page: pageNumber,
  line: z.number().int().min(1),
  qualifiers: findingSchema.shape.qualifiers.partial().optional(),
});
const fixture = z.object({
  kind: z.enum(["company", "tender"]),
  pages: z.array(z.union([z.array(z.string().regex(/^[\x20-\x7e]*$/)).min(1), z.literal("scan")])).min(1).max(120),
  format: z.literal("invalid").optional(),
  labels: z.array(label).optional(),
});
export type Fixture = z.infer<typeof fixture>;
const review = z.object({ document: documentId, state: z.enum(["verified", "pending", "rejected"]) });
const qa = z.object({
  kind: z.literal("qa"), question: z.string().min(1).max(600),
  outcome: z.enum(["answer", "abstain"]), evidence: z.array(ref),
  retrieval: z.array(ref).optional(),
  forbidden: z.array(z.string().min(1)).optional(),
});
const match = z.object({
  kind: z.literal("match"), clause: ref, category: z.string().min(1),
  classification: z.enum(results), evidence: z.array(ref),
  company: z.array(review), profile: z.record(z.string(), z.string()).optional(),
});
const parse = z.object({
  kind: z.literal("parse"), outcome: z.enum(["ready", "ocr", "invalid", "limit"]),
  evidence: z.array(ref).optional(), unreadable: z.array(pageNumber).optional(),
});
const extraction = z.object({
  kind: z.literal("extract"), evidence: z.array(ref.extend({
    category: findingSchema.shape.category,
    type: findingSchema.shape.type,
    qualifiers: findingSchema.shape.qualifiers.partial().optional(),
  })).min(1),
  deadline: z.iso.datetime().nullable().optional(),
  forbidden: z.array(z.string().min(1)).optional(),
});
const caseSchema = z.object({
  id: z.string().regex(/^[A-Z][0-9]{2}$/), category: z.enum(categories),
  description: z.string().min(1), severity: z.enum(severities), impact: z.string().min(1),
  document: documentId, distractors: z.array(documentId).optional(),
  task: z.discriminatedUnion("kind", [qa, match, parse, extraction]),
});
export type EvalCase = z.infer<typeof caseSchema>;

export function annotatedFindings(fixture: Fixture): Finding[] {
  return (fixture.labels ?? []).map(({ page, line, qualifiers, ...fields }) => {
    const source = fixture.pages[page - 1];
    const quote = Array.isArray(source) ? source[line - 1] : undefined;
    return findingSchema.parse({
      ...fields, qualifiers: { ...emptyQualifiers, ...qualifiers }, evidence: { page, quote },
    });
  });
}

function validate(cases: EvalCase[], fixtures: Record<string, Fixture>) {
  const sourceText = (source: Fixture, page: number) => {
    const lines = source.pages[page - 1];
    return Array.isArray(lines) ? normalizeText(lines.join(" ")) : "";
  };
  for (const source of Object.values(fixtures)) annotatedFindings(source);
  if (new Set(cases.map(item => item.id)).size !== cases.length) throw new Error("Evaluation case IDs must be unique.");
  for (const item of cases) {
    const { document, task } = item;
    const primary = fixtures[document];
    if (!primary) throw new Error(`${item.id}: unknown fixture ${document}.`);
    const allowed = new Set([document]);
    if (task.kind === "qa" && (primary.kind !== "tender" || (task.outcome === "answer" && !task.evidence.length) ||
        (task.outcome === "abstain" && task.evidence.length))) throw new Error(`${item.id}: invalid Q&A expectations.`);
    if (task.kind === "match") {
      if (primary.kind !== "tender" || task.clause.document !== document) throw new Error(`${item.id}: readiness requires one tender clause.`);
      for (const reviewed of task.company) {
        if (fixtures[reviewed.document]?.kind !== "company" || allowed.has(reviewed.document)) throw new Error(`${item.id}: invalid company fixture.`);
        allowed.add(reviewed.document);
      }
    }
    for (const decoy of item.distractors ?? []) {
      if (task.kind !== "qa" || primary.kind !== "tender" || decoy === document || fixtures[decoy]?.kind !== "tender") {
        throw new Error(`${item.id}: invalid retrieval distractor.`);
      }
    }
    const refs = [...(task.evidence ?? []), ...(task.kind === "qa" ? task.retrieval ?? [] : []),
      ...(task.kind === "match" ? [task.clause] : [])];
    for (const evidence of refs) {
      const source = fixtures[evidence.document];
      if (!source || !allowed.has(evidence.document) || !sourceText(source, evidence.page).includes(normalizeText(evidence.quote))) {
        throw new Error(`${item.id}: expected evidence is absent from ${evidence.document} page ${evidence.page}.`);
      }
    }
  }
}

export async function loadDataset() {
  const documents = await readFile(new URL("./dataset/fixtures.json", import.meta.url), "utf8");
  const jsonl = await readFile(new URL("./dataset/cases.jsonl", import.meta.url), "utf8");
  const fixtures = z.record(documentId, fixture).parse(JSON.parse(documents));
  const cases = jsonl.split(/\r?\n/).filter(line => line.trim()).map(line => caseSchema.parse(JSON.parse(line)));
  validate(cases, fixtures);
  const fingerprint = createHash("sha256").update(documents).update("\0").update(jsonl).digest("hex");
  return { cases, fixtures, fingerprint };
}

export type Dataset = Awaited<ReturnType<typeof loadDataset>>;
