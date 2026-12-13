import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyQualifiers, type Fact, type Finding, type Requirement } from "../src/lib/domain";
import { deadlineFromSource, groundedFindings, preparePages, verifyEvidence } from "../src/lib/documents";
import { compareRequirements, deriveRequirement } from "../src/lib/matching";
import { finalData } from "../src/lib/analysis";
import { searchGuestTender } from "../src/lib/guest-search";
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

test("a truncated deadline value cannot turn a printed cutoff into an end-of-day deadline", () => {
  const quote = "Submission closes on 18/01/2027 at 3:00 PM IST.";
  for (const value of ["18/01/2027", "18/01/2027 at 3:00", "18/01/2027 at 3:00 PM IST"]) {
    assert.equal(deadlineFromSource(value, quote), "2027-01-18T09:30:00.000Z");
  }
  assert.equal(deadlineFromSource("18/01/2027", quote.replace("3:00", "3.00")), "2027-01-18T09:30:00.000Z");
  assert.equal(deadlineFromSource("18/01/2027", "Deadline 18/01/2027, 15:00:30 IST."), "2027-01-18T09:30:30.000Z");
  assert.equal(deadlineFromSource("18/01/2027", "Deadline 18/01/2027 at 15:00:85 IST."), null);
  assert.equal(deadlineFromSource("18/01/2027", quote.replace("PM IST", "PM UTC")), null);
  assert.equal(deadlineFromSource("18/01/2027", quote.replace("3:00 PM", "26:00")), null);
  assert.equal(deadlineFromSource("18/01/2027", quote + " Revised to 18/01/2027 at 4:00 PM."), null);
  assert.equal(deadlineFromSource("8/01/2027", quote), null);
  assert.equal(deadlineFromSource("18/01/2027", "Close by 3:00 PM IST on 18/01/2027."), null);
  assert.equal(deadlineFromSource("18/01/2027", "Close on 18/01/2027 by 15:00 IST."), null);
  assert.equal(deadlineFromSource("18/01/2027", "Close on 18/01/2027 at 3 PM IST."), "2027-01-18T09:30:00.000Z");
  assert.equal(deadlineFromSource("18/01/2027", "Close on 18/01/2027 at 3:00 PM, UTC."), null);
  assert.equal(deadlineFromSource("18/01/2027", "Close on 18/01/2027 before noon."), null);
  assert.equal(deadlineFromSource("18 Janitor 2027", "Close on 18 Janitor 2027."), null);
});

test("different source-backed cutoffs on the same date stay visible and require deadline review", () => {
  const finding: Finding = { type: "metadata", category: "deadline", label: "Deadline", value: "18/01/2027",
    rule: "review", qualifiers: emptyQualifiers, evidence: { page: 2, quote: "Submission closes on 18/01/2027 at 3 PM IST." } };
  const other = { ...finding, evidence: { ...finding.evidence, quote: "Amended submission closes on 18/01/2027 at 4 PM IST." } };
  const repeated = finalData([finding, finding], "full_text", "tender");
  const conflicting = finalData([finding, other], "full_text", "tender");
  assert.ok("deadline" in repeated && "deadline" in conflicting);
  assert.equal(repeated.deadline, "2027-01-18T09:30:00.000Z");
  assert.equal(conflicting.deadline, null);
  assert.deepEqual(conflicting.metadata.deadline.map(item => item.evidence), [finding.evidence, other.evidence]);
});

test("project comparison restores a shortened FY phrase only from an unambiguous citation", () => {
  const clause: Finding = { ...turnover, category: "experience", rule: "completed_projects_min",
    qualifiers: { ...emptyQualifiers, count: 3, scope: "road projects", period: "2024-25" },
    evidence: { page: 1, quote: "At least three completed road projects during FY 2024-25 are required." } };
  const record: Finding = { ...clause, type: "fact", rule: "review",
    qualifiers: { ...clause.qualifiers, period: "FY 2024-25" },
    evidence: { page: 2, quote: "Three completed road projects during FY 2024-25." } };
  const tender = finalData([clause], "full_text", "tender");
  assert.ok("requirements" in tender);
  const required = tender.requirements[0];
  const provided = finalData([record], "full_text", "company").facts![0];
  assert.equal(required.rule.period, "during FY 2024-25");
  assert.equal(provided.facts.period, required.rule.period);
  const compare = (data: Fact) => compareRequirements([{ ...requirement, ...required }], [data], {})[0].result;
  assert.equal(compare({ ...fact, ...provided }), "MEETS");
  assert.equal(compare({ ...fact, ...provided, verification: "pending" }), "NEEDS VERIFICATION");
  const other = { ...record, evidence: { ...record.evidence, quote: "Three completed road projects during FY 2023-24." } };
  assert.equal(compare({ ...fact, ...finalData([other], "full_text", "company").facts![0] }), "NEEDS VERIFICATION");
  const ambiguous = { ...record, evidence: { ...record.evidence, quote: record.evidence.quote + " Updated in FY 2025-26." } };
  assert.equal(finalData([ambiguous], "full_text", "company").facts![0].facts.period, "FY 2024-25");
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

test("completion wording cannot hide matching or conflicting project records", () => {
  const qualifiers = { ...emptyQualifiers, period: "during FY 2024-25", scope: "completed road projects", count: 3 };
  const clause: Finding = { ...turnover, category: "experience", rule: "completed_projects_min", qualifiers,
    evidence: { page: 1, quote: "A minimum of three completed road projects during FY 2024-25 is mandatory." } };
  const tender = finalData([clause], "full_text", "tender");
  assert.ok("requirements" in tender);
  const projects = { ...requirement, ...tender.requirements[0] };
  assert.equal(projects.rule.scope, "road projects");
  function register(scope: string, count: number, complete: boolean): Fact {
    const quote = `${complete ? "Complete list: " : ""}${count} completed ${scope.replace(/^completed /, "")} during FY 2024-25.`;
    const record: Finding = { ...clause, type: "fact", rule: "review", evidence: { page: 2, quote },
      qualifiers: { ...qualifiers, scope, count, complete } };
    return { ...fact, ...finalData([record], "full_text", "company").facts![0], id: String(count) };
  }
  const assess = (...records: Fact[]) => compareRequirements([projects], records, {})[0];
  const short = register("completed road projects", 2, true);
  const enough = register("road projects", 4, true);
  assert.equal(assess(enough).result, "MEETS");
  assert.equal(assess(short).result, "DOES NOT MEET");
  assert.equal(assess(register("road projects", 2, false)).result, "NEEDS VERIFICATION");
  assert.equal(assess(short, enough).result, "NEEDS VERIFICATION");
  assert.equal(assess(short, enough).company_evidence.length, 2);
  assert.equal(assess(register("completed bridge projects", 4, true)).result, "NOT PROVIDED");
  assert.equal(assess(register("completed rural road projects", 4, true)).result, "NOT PROVIDED");
  const conditional = { ...projects, rule: { ...projects.rule, kind: "review" as const },
    evidence: { page: 1, quote: clause.evidence.quote + " Ongoing or subcontracted work is excluded." } };
  const bridge = register("bridge projects", 4, true);
  assert.equal(compareRequirements([conditional], [bridge], {})[0].result, "NOT PROVIDED");
  assert.equal(compareRequirements([conditional], [enough], {})[0].result, "NEEDS VERIFICATION");
  const alternative = { ...conditional, evidence: { page: 1, quote: "Three completed road projects or bridge projects." } };
  assert.equal(compareRequirements([alternative], [bridge], {})[0].result, "NEEDS VERIFICATION");
  assert.equal(compareRequirements([conditional], [{ ...bridge, facts: { ...bridge.facts, scope: null } }], {})[0].result,
    "NEEDS VERIFICATION");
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

test("a registration type alone is insufficient without verified, consistent supporting evidence", () => {
  const qualifiers = { ...emptyQualifiers, identifier: "GSTIN" };
  const finding: Finding = { ...turnover, category: "registration", rule: "exact_identifier", qualifiers,
    evidence: { page: 1, quote: "The bidder must provide GSTIN registration documentation." } };
  const rule = deriveRequirement(finding);
  assert.equal(rule.kind, "exact_identifier");
  const record: Fact = { ...fact, category: "registration", value: "Sample registration", facts: qualifiers,
    evidence: { page: 2, quote: "GSTIN registration certificate for the sample company." } };
  const assess = (facts: Fact[]) => compareRequirements([{ ...requirement, category: "registration", rule }], facts, {})[0].result;
  assert.equal(assess([]), "NOT PROVIDED");
  assert.equal(assess([record]), "MEETS");
  assert.equal(assess([{ ...record, verification: "pending" }]), "NEEDS VERIFICATION");
  const suspended = { ...record, id: "other", evidence: { page: 3, quote: "GSTIN registration currently suspended." } };
  assert.equal(assess([record, suspended]), "NEEDS VERIFICATION");
  for (const quote of ["The company is not registered for GSTIN.", "GSTIN registration was revoked.", "No GSTIN certificate is available."]) {
    assert.equal(assess([{ ...record, evidence: { page: 2, quote } }]), "NEEDS VERIFICATION");
  }
  assert.equal(deriveRequirement({ ...finding,
    evidence: { page: 1, quote: "The bidder must have a valid GSTIN registration." } }).kind, "review");
});

test("an incomplete register cannot justify rejecting a bidder even if marked complete", () => {
  const qualifiers = { ...emptyQualifiers, scope: "road projects", period: "during FY 2024-25" };
  const projects: Requirement = { ...requirement, category: "experience",
    rule: { ...qualifiers, kind: "completed_projects_min", count: 3 } };
  for (const caveat of ["This is not a complete list.", "Not all records are included.", "All payments received.", "Total two invoices."]) {
    const record: Fact = { ...fact, category: "experience", facts: { ...qualifiers, count: 2, complete: true },
      evidence: { page: 1, quote: `Two completed road projects during FY 2024-25. ${caveat}` } };
    assert.equal(compareRequirements([projects], [record], {})[0].result, "NEEDS VERIFICATION", caveat);
  }
  const qualified: Fact = { ...fact, category: "experience", facts: { ...qualifiers, count: 2, complete: true },
    evidence: { page: 1, quote: "Partial total: two completed road projects during FY 2024-25." } };
  assert.equal(compareRequirements([projects], [qualified], {})[0].result, "NEEDS VERIFICATION");
});

test("keyword search can find related tender terms without confusing a bank guarantee with workmanship", () => {
  const chunks = [{ ordinal: 0, page: 1, body: "Defects liability lasts twelve months." }];
  assert.deepEqual(searchGuestTender(chunks, "Workmanship warranty?", [], null), chunks);
  assert.deepEqual(searchGuestTender(chunks, "Bank guarantee?", [], null), []);
  assert.deepEqual(searchGuestTender(chunks, "Deposit amount?", [], null), []);
});

test("a shortened project scope cannot hide a conflicting company register", () => {
  const fields = { ...emptyQualifiers, scope: "water supply projects", period: "during FY 2025-26" };
  const projects: Requirement = {
    ...requirement, category: "experience", rule: { ...fields, kind: "completed_projects_min", count: 3 },
    evidence: { page: 2, quote: "At least three completed water supply projects during FY 2025-26 are required." },
  };
  const low: Fact = { ...fact, category: "experience", facts: { ...fields, count: 2, complete: true },
    evidence: { page: 1, quote: "Complete list: two completed water supply projects during FY 2025-26." } };
  const high: Fact = { ...low, id: "second", document_id: "other", facts: { ...low.facts, scope: "water supply", count: 4 },
    evidence: { page: 2, quote: "Total: four completed water supply projects during FY 2025-26." } };
  const compare = (...facts: Fact[]) => compareRequirements([projects], facts, {})[0];
  assert.equal(compare(low).result, "DOES NOT MEET");
  assert.equal(compare(high).result, "MEETS");
  for (const verification of ["verified", "pending"] as const) {
    const decision = compare(low, { ...high, verification });
    assert.equal(decision.result, "NEEDS VERIFICATION");
    assert.equal(decision.company_evidence.length, 2);
  }
  const source = { ...turnover, type: "fact" as const, category: "experience", evidence: high.evidence, qualifiers: high.facts };
  assert.equal(finalData([source], "hybrid", "company").facts![0].facts.scope, fields.scope);
  assert.equal(compare({ ...high, evidence: { ...high.evidence,
    quote: high.evidence.quote.replace("water supply", "rural water supply") } }).result, "NOT PROVIDED");
});
