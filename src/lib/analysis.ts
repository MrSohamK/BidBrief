import type { Document, Finding, Job } from "./domain";
import { tenderMetadata } from "./documents";
import { deriveRequirement } from "./matching";

// Normalize the same project qualifiers on both sides of a comparison.
// Completion is checked against the original quote by the matching rule.
function projectQualifiers(item: Finding) {
  const fields = { ...item.qualifiers };
  if (item.category !== "experience") return fields;
  const { quote } = item.evidence;
  const { scope, period } = fields;
  if (scope && fields.count !== null && quote.toLowerCase().includes(scope.toLowerCase())) {
    const work = scope.replace(/^(?:successfully\s+)?completed\s+/i, "");
    if (work.trim()) fields.scope = work;
  }
  const years = quote.match(/\b(?:during\s+|in\s+)?FY\s+\d{4}-\d{2}\b/gi);
  if (period && years?.length === 1 && /^(?:FY\s+)?\d{4}-\d{2}$/i.test(period) &&
      years[0].toLowerCase().endsWith(period.toLowerCase())) fields.period = years[0];
  return fields;
}

export function finalData(findings: Finding[], retrieval: Job["retrieval"], kind: Document["kind"]) {
  const items = Array.from(new Map(findings.map(finding => [
    [finding.type, finding.category, finding.evidence.page, finding.value.toLowerCase()].join("|"), finding,
  ])).values());
  if (kind === "company") return {
    retrieval,
    facts: items.map(item => ({
      category: item.category, label: item.label, value: item.value, evidence: item.evidence, facts: projectQualifiers(item),
    })),
  };
  return {
    ...tenderMetadata(findings), retrieval,
    requirements: items.filter(item => item.type === "requirement").map(item => ({
      category: item.category, title: item.label, description: item.value, evidence: item.evidence,
      rule: deriveRequirement({ ...item, qualifiers: projectQualifiers(item) }),
    })),
  };
}
