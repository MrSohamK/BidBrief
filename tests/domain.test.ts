import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyQualifiers, type Fact, type Finding, type Requirement } from "../src/lib/domain";
import { deadlineFromSource, groundedFindings, preparePages, verifyEvidence } from "../src/lib/documents";
import { compareRequirements, deriveRequirement } from "../src/lib/matching";
import { extractPdf } from "../src/lib/pdf";
import { companyClause, fictionalPdf, tenderClause, textPage } from "./fictional-pdf";

const turnover: Finding = {
  type: "requirement", category: "turnover", label: "Minimum turnover", value: tenderClause, rule: "annual_turnover_min",
  evidence: { page: 2, quote: tenderClause }, qualifiers: { ...emptyQualifiers, fiscalYear: "2024-25", amount: 5_000_000 },
};
const requirement: Requirement = {
  id: "fictitious-requirement", category: turnover.category, title: turnover.label, description: turnover.value,
  evidence: turnover.evidence, rule: deriveRequirement(turnover),
};
const fact: Fact = {
  id: "fictitious-fact", document_id: "fictional-company-pdf", category: "turnover", label: "Annual turnover", value: "INR 65 lakh",
  evidence: { page: 1, quote: companyClause }, facts: { ...emptyQualifiers, fiscalYear: "2024-25", amount: 6_500_000 },
  verification: "verified", created_at: "2026-12-01",
};
const result = (facts: Fact[], profile = {}, incomplete = false) => compareRequirements([requirement], facts, {}, profile, incomplete)[0].result;

test("extracts genuine page text and retains PDF page numbers", async () => {
  const parsed = await extractPdf(fictionalPdf([textPage("Fictional tender package for testing only."), textPage(tenderClause)]));
  assert.equal(parsed.pages, 2);
  assert.deepEqual(parsed.unreadable, []);
  assert.equal(parsed.chunks[1].page, 2);
  assert.equal(parsed.chunks[1].body, tenderClause);
});

test("rejects invalid, empty, corrupted, and oversized PDFs", async () => {
  await assert.rejects(extractPdf(new Uint8Array()), /valid PDF/);
  await assert.rejects(extractPdf(new TextEncoder().encode("%PDF-1.4 corrupted")), /corruption/);
  await assert.rejects(extractPdf(fictionalPdf([""])), /too little readable text/);
  const large = new Uint8Array(10 * 1024 * 1024 + 1);
  large.set(new TextEncoder().encode("%PDF-1.4"));
  await assert.rejects(extractPdf(large), /10 MB/);
  assert.throws(() => preparePages(Array(121).fill(tenderClause)), /120-page/);
});

test("detects image-only scanned PDFs and tracks unreadable pages in mixed PDFs", async () => {
  const raster = "q 100 0 0 100 20 20 cm BI /W 1 /H 1 /BPC 8 /CS /G ID \x80 EI Q";
  await assert.rejects(extractPdf(fictionalPdf([raster])), /OCR is needed/);
  const mixed = await extractPdf(fictionalPdf([textPage(tenderClause), raster]));
  assert.deepEqual(mixed.unreadable, [2]);
});

test("checks exact source excerpts and refuses mismatched document types, pages and fabricated quotes", () => {
  const chunks = preparePages(["Fictional cover for a sample tender package.", tenderClause.repeat(45)]).chunks;
  assert.ok(chunks.length > 2);
  assert.deepEqual(verifyEvidence(turnover.evidence, chunks), turnover.evidence);
  assert.equal(verifyEvidence({ ...turnover.evidence, page: 1 }, chunks), null);
  assert.equal(verifyEvidence({ ...turnover.evidence, quote: tenderClause.replace("50", "75") }, chunks), null);
  assert.equal(groundedFindings([turnover], chunks, "company").length, 0);
  assert.equal(groundedFindings([turnover], chunks, "tender").length, 1);
});

test("reads a source-backed IST deadline and rejects invalid or ambiguous dates", () => {
  assert.equal(deadlineFromSource("25/12/2026 at 3:00 PM IST", "Bids close 25/12/2026 at 3:00 PM IST."), "2026-12-25T09:30:00.000Z");
  assert.equal(deadlineFromSource("25 Dec 2026", "Bids close 25 Dec 2026."), "2026-12-25T18:29:59.000Z");
  assert.equal(deadlineFromSource("24/01/2027 at 3.30 PM IST", "Bid submission closes on 24/01/2027 at 3.30 PM IST."), "2027-01-24T10:00:00.000Z");
  assert.equal(deadlineFromSource("24/01/2027 at 3.30 IST", "Bid submission closes on 24/01/2027 at 3.30 IST."), null);
  assert.equal(deadlineFromSource("24/01/2027 at 13.30 PM IST", "Bid submission closes on 24/01/2027 at 13.30 PM IST."), null);
  assert.equal(deadlineFromSource("30/02/2026", "Close 30/02/2026"), null);
  assert.equal(deadlineFromSource("25/12/2026", "Close 24/12/2026"), null);
});

test("matches only verified and applicable turnover and surfaces missing or conflicting facts", () => {
  assert.equal(requirement.rule.kind, "annual_turnover_min");
  assert.equal(result([fact]), "MEETS");
  assert.equal(result([]), "NOT PROVIDED");
  assert.equal(result([], { turnover: "Self-reported turnover" }), "NEEDS VERIFICATION");
  assert.equal(result([{ ...fact, verification: "pending" }]), "NEEDS VERIFICATION");
  assert.equal(result([fact], {}, true), "NEEDS VERIFICATION");
  assert.equal(result([{ ...fact, facts: { ...fact.facts, fiscalYear: "2023-24" } }]), "NOT PROVIDED");
  assert.equal(result([{ ...fact, facts: { ...fact.facts, amount: 45_000_000 } }]), "NEEDS VERIFICATION");
  const lower = { ...fact, id: "second-fictitious-fact", evidence: { ...fact.evidence, quote: companyClause.replace("65", "45") }, facts: { ...fact.facts, amount: 4_500_000 } };
  assert.equal(result([lower]), "DOES NOT MEET");
  assert.equal(result([fact, lower]), "NEEDS VERIFICATION");
  assert.equal(deriveRequirement({ ...turnover, evidence: { page: 2, quote: tenderClause + " Or submit a guarantee." } }).kind, "review");
});

test("requires comparable, explicitly complete project evidence for a negative count", () => {
  const qualifiers = { ...emptyQualifiers, count: 3, period: "during FY 2024-25", scope: "road projects" };
  const clause = "A minimum of three completed road projects during FY 2024-25 is mandatory.";
  const finding: Finding = { ...turnover, category: "experience", rule: "completed_projects_min", qualifiers, evidence: { page: 1, quote: clause } };
  const projectRequirement = { ...requirement, category: "experience", rule: deriveRequirement(finding) };
  const projectFact = { ...fact, category: "experience", facts: { ...qualifiers, count: 2 }, evidence: { page: 1, quote: "Two completed road projects during FY 2024-25 are evidenced." } };
  assert.equal(compareRequirements([projectRequirement], [projectFact], {})[0].result, "NEEDS VERIFICATION");
  projectFact.facts.complete = true;
  projectFact.evidence.quote = "Total: two completed road projects during FY 2024-25.";
  assert.equal(compareRequirements([projectRequirement], [projectFact], {})[0].result, "DOES NOT MEET");
});

test("never turns unrelated funds into EMD affordability", () => {
  const emd: Requirement = { ...requirement, category: "emd", rule: { kind: "review", ...emptyQualifiers } };
  assert.equal(compareRequirements([emd], [fact], {})[0].result, "NOT PROVIDED");
});
