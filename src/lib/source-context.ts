import { emptyQualifiers, type Chunk, type Evidence, type Finding } from "./domain";
import { normalizeText, verifyEvidence } from "./documents";

type Passage = Pick<Chunk, "page" | "body">;

// A model can omit an alternative or stop quoting just before "or". Keep
// these explicit clauses visible for review without inferring a threshold.
export function preserveTurnoverAlternatives(findings: Finding[], chunks: Passage[]) {
  const result = [...findings];
  for (const { page, body } of chunks) {
    for (const quote of normalizeText(body).split(/(?<!\bRs\.)(?<=[.!?])\s+/i)) {
      if (quote.length > 650 || !/\bturnover\b/i.test(quote) ||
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
