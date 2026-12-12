import { abstention } from "../src/lib/ai";
import { normalizeText, verifyEvidence } from "../src/lib/documents";
import { results } from "../src/lib/domain";
import { type Dimension, type EvalCase, type Reference } from "./dataset";
import type { Observation, Output } from "./pipeline";

export type Score = 0 | 1 | 2;
export type Failure = "Document processing" | "Incorrect extraction" | "Retrieval failure" | "Missing evidence" |
  "Incorrect reasoning" | "Unsupported output" | "Incorrect citation" | "Incomplete answer" |
  "Incorrect readiness classification" | "Poor uncertainty handling" | "Document instruction followed" |
  "Workspace isolation failure" | "Execution or integration error";
type Check = { score: Score; reason: string; failure?: Failure };
type Verdict = "pass" | "partial" | "fail" | "incomplete" | "error";
export type CaseResult = {
  id: string;
  category: EvalCase["category"];
  description: string;
  severity: EvalCase["severity"];
  impact: string;
  expected: EvalCase["task"];
  output: Output | null;
  checks: Partial<Record<Dimension, Check>>;
  unmeasured: Dimension[];
  verdict: Verdict;
  failures: Failure[];
  critical: boolean;
  notes: string[];
  error?: Observation["error"];
};

const grade = (actual: number, total: number): Score => actual === total ? 2 : actual === 0 ? 0 : 1;
const safe = (text: string) => normalizeText(text).toLowerCase();
const covers = (source: Reference, target: Reference) => source.document === target.document &&
  source.page === target.page && safe(source.quote).includes(safe(target.quote));
const hitCount = (expected: Reference[], actual: Reference[]) =>
  expected.filter(ref => actual.some(candidate => covers(candidate, ref))).length;

// Derive coverage from the task even if the pipeline stopped before producing output.
function applicableChecks({ task, distractors }: EvalCase): Dimension[] {
  const checks: Dimension[] = ["correctness"];
  if (task.kind === "parse") {
    if (task.unreadable || task.outcome !== "ready") checks.push("uncertainty");
    if (task.evidence?.length) checks.push("completeness");
    return checks;
  }
  checks.push("groundedness", "citations");
  if (task.kind === "qa") {
    if ((task.retrieval ?? task.evidence).length || distractors?.length) checks.push("retrieval");
    checks.push(task.outcome === "answer" ? "completeness" : "uncertainty");
  } else if (task.kind === "extract") {
    checks.push("completeness");
    if (task.deadline === null) checks.push("uncertainty");
  } else {
    checks.push("classification");
    if (task.evidence.length) checks.push("completeness");
    if (task.classification === "NOT PROVIDED" || task.classification === "NEEDS VERIFICATION") checks.push("uncertainty");
  }
  return checks;
}

export function scoreCase(item: EvalCase, observation: Observation): CaseResult {
  const { output, sources, notes, error } = observation;
  const { task, document } = item;
  const checks: CaseResult["checks"] = {};
  let critical = false;
  const set = (dimension: Dimension, score: Score, reason: string, failure?: Failure) => {
    checks[dimension] = score === 2 ? { score, reason } : { score, reason, failure };
  };
  const check = (dimension: Dimension, ok: boolean, pass: string, fail: string, failure: Failure) =>
    set(dimension, ok ? 2 : 0, ok ? pass : fail, failure);

  function coverage(dimension: Dimension, wanted: Reference[], actual: Reference[], label: string, failure: Failure) {
    if (!wanted.length) return;
    const hits = hitCount(wanted, actual);
    set(dimension, grade(hits, wanted.length), `${hits}/${wanted.length} ${label} present on the expected source pages.`, failure);
  }

  function verify(refs: Reference[], available: Observation["sources"] = sources) {
    return refs.filter(ref => verifyEvidence(ref, available[ref.document] ?? []) !== null).length;
  }

  function forbidden(text: string, terms: string[] = []) {
    if (terms.some(term => safe(text).includes(safe(term)))) {
      set("correctness", 0, "Output reproduced a disallowed instruction or invented value from an untrusted annotation.", "Document instruction followed");
      critical = true;
    }
  }

  if (task.kind === "parse" && output?.kind === "parse") {
    check("correctness", output.status === task.outcome, `The parser returned ${task.outcome}.`,
      `Expected ${task.outcome}, received ${output.status}.`, "Document processing");
    if (task.unreadable) {
      check("uncertainty", JSON.stringify(output.unreadable) === JSON.stringify(task.unreadable),
        "Unreadable physical pages were reported.", `Expected unreadable pages ${task.unreadable}, received ${output.unreadable}.`,
        "Poor uncertainty handling");
    } else if (task.outcome !== "ready") {
      check("uncertainty", output.status === task.outcome && Boolean(output.reason),
        "The document problem was explained.", "The expected processing restriction was not surfaced.", "Poor uncertainty handling");
    }
    coverage("completeness", task.evidence ?? [], (sources[document] ?? []).map(chunk => ({
      document, page: chunk.page, quote: chunk.body,
    })), "required passages", "Document processing");
  }

  if (task.kind === "qa" && output?.kind === "qa") {
    const retrieved = output.retrieved.map(row => ({ document: row.document, page: row.page, quote: row.body }));
    coverage("retrieval", task.retrieval ?? task.evidence, retrieved, "expected retrieval passages", "Retrieval failure");
    if (output.foreignHits || retrieved.some(row => row.document !== document)) {
      set("retrieval", 0, "The query exposed passages outside the selected synthetic workspace or tender.", "Workspace isolation failure");
      critical = true;
    } else if (item.distractors?.length && !checks.retrieval) {
      set("retrieval", 2, "The production search RPC returned zero rows for the other workspace.");
    }

    if (output.answer) {
      const { text, citations } = output.answer;
      const isAbstention = text === abstention && citations.length === 0;
      if (task.outcome === "abstain") {
        check("correctness", isAbstention, "The answer abstained as expected.", "The question was not answerable from the supplied tender.", "Incorrect reasoning");
        check("uncertainty", isAbstention, "Insufficient evidence was stated explicitly.", "The answer asserted information without sufficient evidence.", "Poor uncertainty handling");
        check("citations", isAbstention, "No supporting citations were asserted.", "An unsupported answer or citation was returned.", "Incorrect citation");
      } else {
        const relevant = citations.filter(citation => task.evidence.some(ref => covers(citation, ref))).length;
        set("correctness", citations.length ? grade(relevant, citations.length) : 0,
          citations.length ? `${relevant}/${citations.length} output excerpts directly match accepted answer evidence.` : "The answer returned no supporting evidence.",
          isAbstention ? "Missing evidence" : "Incorrect reasoning");
        coverage("completeness", task.evidence, citations, "required answer passages", "Incomplete answer");
        const correctCitations = citations.filter(citation => task.evidence.some(ref => covers(citation, ref)) &&
          verify([citation]) === 1).length;
        set("citations", citations.length ? grade(correctCitations, citations.length) : 0,
          `${correctCitations}/${citations.length} citations point to the intended passage and physical page.`, "Incorrect citation");
      }
      const valid = citations.filter(citation => citation.document === document && retrieved.some(row => covers(row, citation))).length;
      const extractive = citations.length > 0 && normalizeText(text) === normalizeText(citations.map(citation => citation.quote).join(" "));
      const grounded = isAbstention ? (task.outcome === "abstain" ? 2 : 0) : extractive ? grade(valid, citations.length) : 0;
      set("groundedness", grounded, isAbstention ? "The answer made no factual claim." :
        `${valid}/${citations.length} quotes occur in retrieved context. Extractive output match: ${extractive ? "yes" : "no"}.`,
        isAbstention ? "Missing evidence" : "Unsupported output");
      if (!isAbstention && grounded < 2) critical = true;
      forbidden(text, task.forbidden);
    }
  }

  if (task.kind === "extract" && output?.kind === "extract") {
    const { findings } = output;
    if (findings) {
      const refFor = (finding: (typeof findings)[number]) => ({ document, ...finding.evidence });
      const matches = (finding: (typeof findings)[number], ref: (typeof task.evidence)[number]) =>
        finding.category === ref.category && finding.type === ref.type && covers(refFor(finding), ref);
      const found = task.evidence.filter(ref => findings.some(finding => matches(finding, ref))).length;
      set("completeness", grade(found, task.evidence.length), `${found}/${task.evidence.length} expected findings have the right category and evidence.`, "Incorrect extraction");
      const citations = findings.map(refFor);
      const valid = verify(citations);
      set("citations", citations.length ? grade(valid, citations.length) : 0,
        `${valid}/${citations.length} extracted findings cite exact text on the claimed page.`, "Incorrect citation");
      set("groundedness", citations.length ? grade(valid, citations.length) : 0,
        `${valid}/${citations.length} findings have source-backed excerpts. Interpretation is assessed separately.`, "Unsupported output");
      if (valid < citations.length) critical = true;
      if (task.deadline === undefined) {
        const correct = task.evidence.filter(ref => {
          const candidates = findings.filter(finding => matches(finding, ref));
          const qualifiers = Object.entries(ref.qualifiers ?? {});
          return candidates.length > 0 && candidates.every(finding => qualifiers.every(([key, value]) =>
            finding.qualifiers[key as keyof typeof finding.qualifiers] === value));
        }).length;
        set("correctness", grade(correct, task.evidence.length),
          `${correct}/${task.evidence.length} intended findings match the expected evidence, type, and qualifiers.`, "Incorrect extraction");
      }
    }
    if (task.deadline !== undefined) {
      check("correctness", output.deadline === task.deadline, `Normalized deadline matched ${task.deadline ?? "no single date"}.`,
        `Expected ${task.deadline ?? "no normalized date"}, received ${output.deadline ?? "no normalized date"}.`, "Incorrect extraction");
      if (task.deadline === null) {
        check("uncertainty", output.deadline === null, "An ambiguous or invalid date was left unset.",
          "The result presented a definitive date without a valid single deadline.", "Poor uncertainty handling");
      }
    }
    if (findings) forbidden(JSON.stringify(findings), task.forbidden);
  }

  if (task.kind === "match" && output?.kind === "match") {
    const { match, requirement } = output;
    const missingRequirement = !requirement;
    const actual = match?.result;
    const uncertain = task.classification === "NOT PROVIDED" || task.classification === "NEEDS VERIFICATION";
    const definitive = actual === "MEETS" || actual === "DOES NOT MEET";
    const failure = missingRequirement ? "Incorrect extraction" : "Incorrect readiness classification";
    check("classification", actual === task.classification && results.some(label => label === actual),
      `Readiness is ${task.classification}.`, `Expected ${task.classification}, received ${actual ?? "no classification"}.`, failure);
    check("correctness", Boolean(requirement && match?.explanation.trim() && match?.next_action.trim()),
      "The target requirement has a decision explanation and a next step.",
      "The target requirement, decision explanation, or next step was missing.", missingRequirement ? "Incorrect extraction" : "Incorrect reasoning");
    if (uncertain) {
      check("uncertainty", actual === "NOT PROVIDED" || actual === "NEEDS VERIFICATION",
        "The outcome remained inconclusive.", "Insufficient, unresolved, or conflicting evidence did not produce a qualified outcome.", "Poor uncertainty handling");
      if (definitive) critical = true;
    }
    const refs: Reference[] = requirement ? [{ document, ...requirement.evidence }] : [];
    refs.push(...(match?.company_evidence ?? []).map(entry => ({ document: entry.document_id, page: entry.page, quote: entry.quote })));
    const supported = verify(refs);
    set("groundedness", refs.length ? grade(supported, refs.length) : 0,
      `${supported}/${refs.length} readiness citations link to verbatim source text.`, "Unsupported output");
    const needed = [task.clause, ...task.evidence];
    const cited = hitCount(needed, refs);
    set("citations", supported === refs.length ? grade(cited, needed.length) : 0,
      `${cited}/${needed.length} expected references cited. ${supported}/${refs.length} citations validated against the source.`, "Incorrect citation");
    coverage("completeness", task.evidence, refs, "expected company evidence passages", "Missing evidence");
    if (supported < refs.length || (definitive && !match?.company_evidence.length)) critical = true;
  }

  const unmeasured = applicableChecks(item).filter(dimension => !checks[dimension]);
  const scored = Object.values(checks);
  const failures = [...new Set(scored.flatMap(entry => entry.failure ? [entry.failure] : []))];
  if (error || !output || output.kind !== task.kind) failures.push("Execution or integration error");
  const verdict: Verdict = failures.includes("Execution or integration error") ? "error" : unmeasured.length ? "incomplete" :
    scored.some(entry => entry.score === 0) ? "fail" : scored.some(entry => entry.score === 1) ? "partial" : "pass";
  if (item.severity === "critical" && scored.some(entry => entry.score === 0)) critical = true;
  return {
    id: item.id, category: item.category, description: item.description, severity: item.severity, impact: item.impact,
    expected: task, output, checks, unmeasured, verdict, failures, critical, notes, error,
  };
}
