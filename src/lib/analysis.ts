import type { Document, Finding, Job } from "./domain";
import { tenderMetadata } from "./documents";
import { deriveRequirement } from "./matching";

export function finalData(findings: Finding[], retrieval: Job["retrieval"], kind: Document["kind"]) {
  const items = Array.from(new Map(findings.map(finding => [
    [finding.type, finding.category, finding.evidence.page, finding.value.toLowerCase()].join("|"), finding,
  ])).values());
  if (kind === "company") return {
    retrieval,
    facts: items.map(({ category, label, value, evidence, qualifiers }) => ({ category, label, value, evidence, facts: qualifiers })),
  };
  return {
    ...tenderMetadata(items), retrieval,
    requirements: items.filter(item => item.type === "requirement").map(item => ({
      category: item.category, title: item.label, description: item.value, evidence: item.evidence, rule: deriveRequirement(item),
    })),
  };
}
