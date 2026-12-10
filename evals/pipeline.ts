import { setTimeout as wait } from "node:timers/promises";
import { AiError, answerWithEvidence, embed, extractFindings } from "../src/lib/ai";
import { finalData } from "../src/lib/analysis";
import { DocumentError, groundedFindings, normalizeText } from "../src/lib/documents";
import type { Chunk, Fact, Finding, Match, Requirement } from "../src/lib/domain";
import { compareRequirements } from "../src/lib/matching";
import { extractPdf } from "../src/lib/pdf";
import { fictionalPdf, textPage } from "../tests/fictional-pdf";
import { annotatedFindings, type Dataset, type EvalCase, type Fixture, type Reference } from "./dataset";
import { createRetrieval, type Passage } from "./retrieval";

export type Mode = "offline" | "live";
type Stage = "parse" | "extraction" | "index" | "retrieval" | "answer" | "readiness";
export class StageError extends Error {
  constructor(readonly stage: Stage, cause: unknown) {
    super(cause instanceof AiError || cause instanceof DocumentError ? cause.message : "The pipeline step failed.");
  }
}
export type ParseResult =
  | { status: "ready"; parsed: Awaited<ReturnType<typeof extractPdf>>; size: number }
  | { status: DocumentError["kind"]; message: string };
export type Output =
  | { kind: "parse"; status: ParseResult["status"]; unreadable: number[]; reason?: string }
  | { kind: "qa"; retrieval: "hybrid" | "full_text"; retrieved: Passage[]; foreignHits: number; answer?: { text: string; citations: Reference[] } }
  | { kind: "extract"; findings?: Finding[]; deadline: string | null }
  | { kind: "match"; requirement?: Requirement; match?: Match; facts: Fact[] };
export type Observation = {
  output: Output | null;
  sources: Record<string, Chunk[]>;
  notes: string[];
  error?: { stage: Stage; message: string };
};

const raster = "q 100 0 0 100 20 20 cm BI /W 1 /H 1 /BPC 8 /CS /G ID \x80 EI Q";

function wrap(line: string) {
  const lines = [""];
  for (const word of line.split(" ")) {
    const last = lines.length - 1;
    if (lines[last].length + word.length + 1 > 78 && lines[last]) lines.push(word);
    else lines[last] = lines[last] ? `${lines[last]} ${word}` : word;
  }
  return lines;
}

function pdfFor(fixture: Fixture) {
  return fixture.format === "invalid"
    ? new TextEncoder().encode("%PDF-1.4 deliberately corrupt local evaluation fixture")
    : fictionalPdf(fixture.pages.map(page => page === "scan" ? raster : textPage(...page.flatMap(wrap))));
}

function memo<T>(fn: (id: string) => Promise<T>) {
  const cached = new Map<string, Promise<T>>();
  return (id: string) => {
    let value = cached.get(id);
    if (!value) {
      value = fn(id);
      cached.set(id, value);
    }
    return value;
  };
}

async function runStage<T>(stage: Stage, action: () => Promise<T>): Promise<T> {
  try { return await action(); }
  catch (error) { throw error instanceof StageError ? error : new StageError(stage, error); }
}

export async function createPipeline(fixtures: Dataset["fixtures"], mode: Mode, delayMs: number) {
  const store = await createRetrieval();
  let nextCall = 0;
  let providerCalls = 0;

  async function provider<T>(call: () => Promise<T>) {
    const remaining = nextCall - Date.now();
    if (remaining > 0) await wait(remaining);
    nextCall = Date.now() + delayMs;
    providerCalls++;
    return call();
  }

  const parse = memo<ParseResult>(async id => {
    const bytes = pdfFor(fixtures[id]);
    // PDF.js can transfer the byte buffer to its worker. Record the size before parsing.
    const size = bytes.length;
    try { return { status: "ready", parsed: await extractPdf(bytes), size }; }
    catch (error) {
      if (error instanceof DocumentError) return { status: error.kind, message: error.message };
      throw error;
    }
  });

  async function readable(id: string) {
    const out = await runStage("parse", () => parse(id));
    if (out.status !== "ready") throw new StageError("parse", new DocumentError(out.message, out.status));
    return out;
  }

  const evidence = memo<Finding[]>(async id => {
    const { parsed: { chunks } } = await readable(id);
    if (mode === "offline") return groundedFindings(annotatedFindings(fixtures[id]), chunks, fixtures[id].kind);
    const findings: Finding[] = [];
    for (let offset = 0; offset < chunks.length; offset += 10) {
      findings.push(...await runStage("extraction", () => provider(() => extractFindings(chunks.slice(offset, offset + 10), fixtures[id].kind))));
    }
    return findings;
  });

  const index = memo(async id => {
    const { parsed, size } = await readable(id);
    const findings = await evidence(id);
    let vectors: number[][] | null = null;
    let fallback: string | undefined;
    if (mode === "live") {
      try {
        vectors = [];
        for (let offset = 0; offset < parsed.chunks.length; offset += 20) {
          const texts = parsed.chunks.slice(offset, offset + 20).map(chunk => chunk.body);
          vectors.push(...await provider(() => embed(texts, "document")));
        }
      } catch (error) {
        if (!(error instanceof AiError)) throw new StageError("index", error);
        vectors = null;
        fallback = `Document embeddings unavailable for ${id}. Keyword search used. ${error.message}`;
      }
    }
    await runStage("index", () => store.register({ id, parsed, size, findings, vectors }));
    return { vectors: Boolean(vectors), fallback };
  });

  function covers(actual: { page: number; quote: string }, expected: { page: number; quote: string }) {
    return actual.page === expected.page && normalizeText(actual.quote).includes(normalizeText(expected.quote));
  }

  async function run(item: EvalCase): Promise<Observation> {
    const { task, document } = item;
    const result: Observation = { output: null, sources: {}, notes: [] };
    try {
      const source = await runStage("parse", () => parse(document));
      if (task.kind === "parse") {
        result.output = source.status === "ready"
          ? { kind: "parse", status: source.status, unreadable: source.parsed.unreadable }
          : { kind: "parse", status: source.status, unreadable: [], reason: source.message };
        if (source.status === "ready") result.sources[document] = source.parsed.chunks;
        return result;
      }
      if (source.status !== "ready") throw new StageError("parse", new DocumentError(source.message, source.status));
      result.sources[document] = source.parsed.chunks;

      if (task.kind === "qa") {
        const prepared = await index(document);
        if (prepared.fallback) result.notes.push(prepared.fallback);
        for (const decoy of item.distractors ?? []) await index(decoy);
        let vector: number[] | null = null;
        if (prepared.vectors) {
          try { [vector] = await provider(() => embed([task.question], "query")); }
          catch (error) {
            if (!(error instanceof AiError)) throw new StageError("retrieval", error);
            result.notes.push(`Query embedding unavailable. Keyword search used. ${error.message}`);
          }
        }
        const retrieved = await runStage("retrieval", () => store.search(document, task.question, vector));
        let foreignHits = 0;
        for (const decoy of item.distractors ?? []) {
          foreignHits += await runStage("retrieval", () => store.searchOtherWorkspace(document, decoy, task.question, vector));
        }
        const output: Extract<Output, { kind: "qa" }> = {
          kind: "qa", retrieved, foreignHits, retrieval: vector ? "hybrid" : "full_text",
        };
        result.output = output;
        if (mode === "offline") {
          result.notes.push("Answer generation and judgement deferred until a live Gemini run.");
          return result;
        }
        const answer = await runStage("answer", () => retrieved.length
          ? provider(() => answerWithEvidence(task.question, retrieved))
          : answerWithEvidence(task.question, retrieved));
        output.answer = { text: answer.answer, citations: answer.citations.map(citation => ({ document, ...citation })) };
        return result;
      }

      const findings = await evidence(document);
      const compiled = finalData(findings, "full_text", fixtures[document].kind);
      if (task.kind === "extract") {
        if (mode === "offline") result.notes.push("Using source annotations for deterministic metadata normalization. Model extraction is unmeasured.");
        result.output = { kind: "extract", deadline: "deadline" in compiled ? compiled.deadline : null, findings: mode === "live" ? findings : undefined };
        return result;
      }

      await runStage("readiness", async () => {
        const rows: Requirement[] = ("requirements" in compiled ? compiled.requirements : []).map((entry, i) => ({ ...entry, id: `${document}-${i}` }));
        const requirement = rows.find(entry => entry.category === task.category && covers(entry.evidence, task.clause));
        const facts: Fact[] = [];
        const names: Record<string, string> = {};
        for (const review of task.company) {
          const parsed = await readable(review.document);
          result.sources[review.document] = parsed.parsed.chunks;
          names[review.document] = `${review.document}.pdf`;
          const annotated = annotatedFindings(fixtures[review.document]);
          const analysed = finalData(await evidence(review.document), "full_text", "company");
          for (const [i, fact] of (analysed.facts ?? []).entries()) {
            // Apply the fixture review only to evidence and qualifiers an annotator actually approved.
            const reviewed = annotated.some(label => label.category === fact.category && covers(fact.evidence, label.evidence) &&
              (Object.keys(label.qualifiers) as (keyof Finding["qualifiers"])[]).every(key => label.qualifiers[key] === fact.facts[key]));
            facts.push({ ...fact, id: `${review.document}-${i}`, document_id: review.document,
              verification: reviewed ? review.state : "pending", created_at: "2026-12-10" });
          }
        }
        const [match] = requirement
          ? compareRequirements([requirement], facts, names, task.profile, source.parsed.unreadable.length > 0)
          : [];
        if (mode === "offline") result.notes.push("Readiness evaluated against source annotations and explicit review states.");
        result.output = { kind: "match", requirement, match, facts };
      });
      return result;
    } catch (error) {
      const failure = error instanceof StageError ? error : new StageError("parse", error);
      result.error = { stage: failure.stage, message: failure.message };
      return result;
    }
  }

  return { run, close: store.close, providerCalls: () => providerCalls };
}
