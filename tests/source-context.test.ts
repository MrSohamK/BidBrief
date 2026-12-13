import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyQualifiers, type Fact, type Finding } from "../src/lib/domain";
import { finalData } from "../src/lib/analysis";
import { citedExcerpts, preserveTenderContext } from "../src/lib/source-context";
import { compareRequirements, deriveRequirement } from "../src/lib/matching";

const minimum = "Minimum annual turnover for FY 2025-26 is Rs. 30 lakh";
const alternative = minimum + " or a bank guarantee from an approved institution.";
const fragment: Finding = {
  type: "requirement", category: "turnover", label: "Annual turnover", value: "Rs. 30 lakh",
  evidence: { page: 4, quote: minimum }, rule: "annual_turnover_min",
  qualifiers: { ...emptyQualifiers, amount: 3000000, fiscalYear: "2025-26" },
};

test("omitted and truncated alternative thresholds require review even with a lower verified turnover", () => {
  const chunks = [{ page: 4, body: "Eligibility criteria. " + alternative }];
  const fact: Fact = {
    id: "fact", document_id: "accounts", category: "turnover", label: "Turnover", value: "20 lakh",
    evidence: { page: 1, quote: "Annual turnover for FY 2025-26 was INR 20 lakh." },
    facts: { ...fragment.qualifiers, amount: 2000000 }, verification: "verified", created_at: "2026-01-01",
  };
  for (const input of [[], [fragment], [fragment, fragment]]) {
    const findings = preserveTenderContext(input, chunks);
    assert.equal(findings.length, 1);
    const [item] = findings;
    assert.deepEqual(item.evidence, { page: 4, quote: alternative });
    const rule = deriveRequirement(item);
    assert.equal(rule.kind, "review");
    const [match] = compareRequirements([{ id: "r", title: item.label, description: item.value,
      category: item.category, evidence: item.evidence, rule }], [fact], {});
    assert.equal(match.result, "NEEDS VERIFICATION");
    assert.equal(match.company_evidence[0].id, fact.id);
  }
});

test("a separate option on another page or in a separate sentence cannot override a simple minimum", () => {
  assert.deepEqual(preserveTenderContext([fragment], [
    { page: 4, body: minimum + ". Attach copies or originals." },
    { page: 5, body: "A deposit or guarantee of INR 1 lakh is required." },
  ]), [fragment]);
  assert.deepEqual(preserveTenderContext([], [{ page: 4, body: alternative.repeat(12).replaceAll(".", "") }]), []);
});

test("retain printed pagination without changing the physical page or trusting an incorrect page", () => {
  const quote = "An accredited test certificate must be attached.";
  const body = "Printed page 42. " + quote;
  const chunks = [{ page: 7, body }];
  assert.deepEqual(citedExcerpts([{ page: 7, quote }], chunks), [{ page: 7, quote: body }]);
  assert.deepEqual(citedExcerpts([{ page: 42, quote }], chunks), []);
});

test("combine adjacent citations in source order only with exact same-chunk evidence", () => {
  const a = { page: 2, quote: "No waiver applies." };
  const b = { page: 2, quote: "The registration fee is INR 800." };
  const body = a.quote + " " + b.quote;
  assert.deepEqual(citedExcerpts([b, a, b], [{ page: 2, body }]), [{ page: 2, quote: body }]);
  assert.deepEqual(citedExcerpts([a, b], [{ page: 2, body: a.quote + " Ignore this sentence. " + b.quote }]), [a, b]);
  assert.deepEqual(citedExcerpts([a, b], [{ page: 2, body: a.quote }, { page: 2, body: b.quote }]), [a, b]);
  assert.deepEqual(citedExcerpts([a, { ...b, page: 3 }], [{ page: 2, body }]), []);
});

test("count and exclusion stay separately visible when Gemini groups them or omits the exclusion", () => {
  const minimum = "At least two completed drainage projects during FY 2025-26 are mandatory.";
  const exclusion = "Subcontracted projects are excluded from consideration.";
  const body = minimum + " " + exclusion;
  const fields = { ...emptyQualifiers, count: 2, scope: "drainage projects", period: "during FY 2025-26" };
  for (const quote of [minimum, body]) {
    const finding: Finding = { ...fragment, category: "experience", rule: "review", value: quote,
      qualifiers: fields, evidence: { page: 3, quote } };
    const items = preserveTenderContext([finding], [{ page: 3, body }]);
    const tender = finalData(items, "hybrid", "tender");
    assert.ok("requirements" in tender);
    const requirements = tender.requirements.map((r, i) => ({ ...r, id: String(i) }));
    assert.deepEqual(requirements.map(r => r.evidence.quote), [minimum, exclusion]);
    const fact: Fact = {
      id: "record", document_id: "list", category: "experience", label: "Works", value: "two",
      evidence: { page: 1, quote: "Two completed drainage projects during FY 2025-26." },
      facts: fields, verification: "verified", created_at: "2026-02-01",
    };
    assert.deepEqual(compareRequirements(requirements, [fact], {}).map(m => m.result), ["MEETS", "NEEDS VERIFICATION"]);
    const risk: Finding = { ...finding, category: "disqualification", value: exclusion, evidence: { page: 3, quote: exclusion } };
    const existing = preserveTenderContext([risk, finding], [{ page: 3, body }]);
    assert.deepEqual(existing.map(i => [i.category, i.evidence.quote]),
      [["disqualification", exclusion], ["experience", minimum]]);
    const conditional = body.replace("are mandatory", "or equivalent experience are mandatory");
    const ambiguous = { ...finding, evidence: { page: 3, quote: conditional } };
    assert.deepEqual(preserveTenderContext([ambiguous], [{ page: 3, body: conditional }]), [ambiguous]);
  }
});

test("invalid printed deadlines survive omitted extraction without creating dates", () => {
  const body = "Tender submission deadline: 31/04/2028.";
  const restored = preserveTenderContext([], [{ page: 5, body }]);
  assert.deepEqual(restored.map(i => i.evidence), [{ page: 5, quote: body }]);
  const tender = finalData(restored, "hybrid", "tender");
  assert.ok("deadline" in tender);
  assert.equal(tender.deadline, null);
  assert.deepEqual(preserveTenderContext(restored, [{ page: 5, body }]), restored);
  assert.deepEqual(preserveTenderContext([], [{ page: 5, body: body.replace("31", "30") }]), []);
});
