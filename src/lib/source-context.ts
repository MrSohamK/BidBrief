import { emptyQualifiers, type Chunk, type Evidence, type Finding } from "./domain";
import { deadlineFromSource, normalizeText, verifyEvidence } from "./documents";
import { deriveRequirement } from "./matching";

type Passage = Pick<Chunk, "page" | "body">;

// A numeric minimum and a separate exclusion need two decisions. Only
// separate them when the first sentence supports the count on its own.
function separateExclusions(items: Finding[], page: number, minimum: string, exclusion: string) {
  if (!/\bcompleted\b.+\bprojects?\b/i.test(minimum) ||
      /\b(?:if|except|unless|waiver|alternative|may|not(?! less than)|optional|relaxed|subject to)\b/i.test(minimum) ||
      !/\b(?:projects?|work|contracts?) (?:are |is |shall be )?excluded\b/i.test(exclusion)) return;
  const combined = minimum + " " + exclusion;
  const isExperience = (item: Finding) => item.type === "requirement" && item.category === "experience" &&
    item.evidence.page === page;
  const count = items.find(item => isExperience(item) &&
    (item.evidence.quote === combined || item.evidence.quote === minimum));
  if (!count) return;
  const numeric: Finding = {
    ...count, rule: "completed_projects_min", label: "Completed project count only",
    value: minimum + " Check the separate exclusions before relying on this count.",
    evidence: { page, quote: minimum },
  };
  if (numeric.value.length > 650 || deriveRequirement(numeric).kind !== "completed_projects_min") return;
  for (let i = items.length - 1; i >= 0; i--) {
    if (isExperience(items[i]) && [minimum, exclusion, combined].includes(items[i].evidence.quote)) items.splice(i, 1);
  }
  items.push(numeric);
  // Gemini may already list the same exclusion as a disqualification.
  // Preserve that risk entry without counting it again as experience.
  if (items.some(item => item.type === "requirement" && item.rule === "review" &&
      item.evidence.page === page && item.evidence.quote === exclusion)) return;
  items.push({
    type: "requirement", category: "experience", label: "Check project exclusions",
    rule: "review", value: exclusion, evidence: { page, quote: exclusion }, qualifiers: { ...emptyQualifiers },
  });
}

export function preserveTenderContext(findings: Finding[], chunks: Passage[]) {
  const result = [...findings];
  for (const { page, body } of chunks) {
    const sentences = normalizeText(body).split(/(?<!\bRs\.)(?<=[.!?])\s+/i);
    for (const [index, quote] of sentences.entries()) {
      if (quote.length < 12 || quote.length > 650) continue;
      const next = sentences[index + 1];
      if (next && next.length <= 650) separateExclusions(result, page, quote, next);

      // An impossible printed date can be omitted by the model. Keep it
      // visible for review without creating a normalized cutoff.
      const date = quote.match(/\b(?:bid|tender) submission deadline\s*(?:is|:)?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{4})\b/i)?.[1];
      if (date && !deadlineFromSource(date, date) && !result.some(item =>
        item.type === "metadata" && item.category === "deadline" && item.evidence.page === page && item.evidence.quote.includes(date))) {
        result.push({ type: "metadata", category: "deadline", label: "Check printed deadline",
          value: date, evidence: { page, quote }, qualifiers: { ...emptyQualifiers }, rule: "review" });
      }

      // A model may omit an alternative or stop quoting just before "or".
      if (!/\bturnover\b/i.test(quote) ||
          !/\b(?:minimum|at least|not less than)\b/i.test(quote) ||
          !/\b(?:or|alternatively|in lieu of)\b/i.test(quote) ||
          !/(?:₹|\bINR\b|\bRs\b\.?)\s*[\d,]+/i.test(quote)) continue;

      const related = (item: Finding) => item.type === "requirement" && item.category === "turnover" &&
        item.evidence.page === page && (quote.includes(item.evidence.quote) || item.evidence.quote.includes(quote));
      // Retain a longer verified excerpt if the model also captured caveats.
      const evidence = result.find(item => related(item) && item.evidence.quote.includes(quote))?.evidence ?? { page, quote };
      for (let i = result.length - 1; i >= 0; i--) {
        if (related(result[i])) result.splice(i, 1);
      }
      result.push({
        type: "requirement", category: "turnover", label: "Turnover and alternatives",
        value: evidence.quote, evidence, qualifiers: { ...emptyQualifiers }, rule: "review",
      });
    }
  }
  return result;
}

// Keep printed pagination as context. It never determines the physical page.
function withPageLabel(excerpt: Evidence, chunks: Passage[]) {
  for (const chunk of chunks) {
    if (chunk.page !== excerpt.page) continue;
    const body = normalizeText(chunk.body);
    const start = body.indexOf(excerpt.quote);
    if (start < 0 || start !== body.lastIndexOf(excerpt.quote)) continue;
    const label = body.slice(0, start).match(/\b(?:printed\s+)?page\s+\d+(?:\s+of\s+\d+)?[.:–-]?\s+$/i)?.[0];
    if (label && label.length + excerpt.quote.length <= 650) return { ...excerpt, quote: label + excerpt.quote };
  }
  return excerpt;
}

export function citedExcerpts(excerpts: Evidence[], chunks: Passage[]) {
  const citations: Evidence[] = [];
  for (const excerpt of excerpts) {
    const item = verifyEvidence(excerpt, chunks);
    if (!item) return [];
    let current = withPageLabel(item, chunks);
    // Join adjacent selections in source order, even if returned in reverse.
    // Never bridge an omitted sentence or join text from different chunks.
    for (let i = 0; i < citations.length;) {
      const other = citations[i];
      if (other.page !== current.page) { i++; continue; }
      const a = current.quote, b = other.quote;
      const joined = a.includes(b) ? a : b.includes(a) ? b :
        [a + " " + b, b + " " + a].find(quote =>
          quote.length <= 650 && verifyEvidence({ page: current.page, quote }, chunks));
      if (!joined) { i++; continue; }
      current = { page: current.page, quote: joined };
      citations.splice(i, 1);
      i = 0;
    }
    citations.push(current);
  }
  return citations;
}
