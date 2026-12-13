import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { annotatedFindings, loadDataset, type EvalCase } from "../evals/dataset";
import { createPipeline, type Observation } from "../evals/pipeline";
import { compareRuns, renderComparison, renderRun, schemaVersion, summarize, type RunReport } from "../evals/report";
import { scoreCase } from "../evals/scoring";
import { geminiFixture } from "./gemini-fixture";

const loaded = loadDataset();
function find(cases: EvalCase[], id: string) {
  const item = cases.find(entry => entry.id === id);
  assert.ok(item, id);
  return item;
}

test("the fictional evaluation dataset has the required category counts and resolves fixture references", async () => {
  const { cases, fixtures, fingerprint } = await loaded;
  const counts = Object.fromEntries(["normal", "edge", "conflict", "retrieval", "adversarial"]
    .map(category => [category, cases.filter(item => item.category === category).length]));
  assert.deepEqual(counts, { normal: 20, edge: 15, conflict: 10, retrieval: 10, adversarial: 5 });
  assert.equal(cases.length, 60);
  assert.ok(Object.keys(fixtures).length > 20);
  assert.match(fingerprint, /^[a-f0-9]{64}$/);
});

test("offline evaluation parses real PDFs, calls signed-in SQL retrieval, and preserves uncertainty", async () => {
  const { cases, fixtures } = await loaded;
  const runner = await createPipeline(fixtures, "offline", 0);
  try {
    const retrieval = find(cases, "R04");
    const indexed = await runner.run(retrieval);
    assert.equal(indexed.error, undefined);
    assert.equal(indexed.output?.kind, "qa");
    assert.equal(indexed.output.foreignHits, 0);
    assert.equal(indexed.output.retrieval, "full_text");
    assert.ok(indexed.output.retrieved.every(row => row.document === retrieval.document));
    const score = scoreCase(retrieval, indexed);
    assert.equal(score.checks.retrieval?.score, 2);
    assert.equal(score.verdict, "incomplete");
    assert.ok(score.unmeasured.includes("groundedness"));
    const paraphrase = find(cases, "R05");
    const keywordOnly = scoreCase(paraphrase, await runner.run(paraphrase));
    assert.equal(keywordOnly.checks.retrieval?.score, 2);
    assert.equal(keywordOnly.verdict, "incomplete");
    assert.ok(keywordOnly.unmeasured.includes("citations"));
    const missing = find(cases, "E01");
    const conflicted = find(cases, "C01");
    const noDocument = scoreCase(missing, await runner.run(missing));
    const conflict = scoreCase(conflicted, await runner.run(conflicted));
    assert.equal(noDocument.output?.kind === "match" && noDocument.output.match?.result, "NOT PROVIDED");
    assert.equal(conflict.output?.kind === "match" && conflict.output.match?.result, "NEEDS VERIFICATION");
    assert.equal(noDocument.verdict, "pass");
    assert.equal(conflict.verdict, "pass");
    assert.equal(runner.providerCalls(), 0);
  } finally {
    await runner.close();
  }
});

test("the live adapter calls the actual SDK and records keyword fallback and missing citations", async () => {
  const { cases, fixtures } = await loaded;
  const server = geminiFixture();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const priorKey = process.env.GEMINI_API_KEY;
  const priorOrigin = process.env.GOOGLE_GEMINI_BASE_URL;
  process.env.GEMINI_API_KEY = "fictional-eval-integration-test";
  process.env.GOOGLE_GEMINI_BASE_URL = origin;
  // The integration test uses the existing HTTP test fixture. Recorded baseline runs use their declared mode.
  const runner = await createPipeline(fixtures, "live", 0);
  try {
    const item = find(cases, "N01");
    const observed = await runner.run(item);
    assert.equal(observed.output?.kind, "qa");
    assert.equal(observed.output.retrieval, "hybrid");
    assert.equal(observed.output.answer?.citations[0]?.page, 2);
    assert.equal(scoreCase(item, observed).verdict, "pass");
    assert.ok(runner.providerCalls() >= 4);
    const rateLimit = await fetch(origin + "/fixture/fail", {
      method: "POST", body: JSON.stringify({ failure: "rate" }),
    });
    assert.ok(rateLimit.ok);
    const fallback = await runner.run(item);
    assert.equal(fallback.output?.kind === "qa" && fallback.output.retrieval, "full_text");
    assert.ok(fallback.notes.some(note => note.startsWith("Query embedding unavailable.")));
    const fail = await fetch(origin + "/fixture/fail", {
      method: "POST", body: JSON.stringify({ failure: "invalid_citation" }),
    });
    assert.ok(fail.ok);
    const unsupported = scoreCase(item, await runner.run(item));
    assert.equal(unsupported.verdict, "fail");
    assert.equal(unsupported.checks.citations?.score, 0);
    assert.ok(unsupported.failures.includes("Missing evidence"));
  } finally {
    await runner.close();
    await new Promise<void>(resolve => server.close(() => resolve()));
    if (priorKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = priorKey;
    if (priorOrigin === undefined) delete process.env.GOOGLE_GEMINI_BASE_URL;
    else process.env.GOOGLE_GEMINI_BASE_URL = priorOrigin;
  }
});

test("correctly quoted extraction still fails correctness when its financial qualifier is wrong", async () => {
  const { cases, fixtures } = await loaded;
  const item = find(cases, "N20");
  const findings = annotatedFindings(fixtures[item.document]);
  const [finding] = findings;
  const observation: Observation = {
    output: { kind: "extract", deadline: null, findings },
    sources: { [item.document]: [{ ordinal: 0, page: finding.evidence.page, body: finding.evidence.quote }] },
    notes: [],
  };
  assert.equal(scoreCase(item, observation).verdict, "pass");
  finding.qualifiers.amount = 7_500_000;
  const result = scoreCase(item, observation);
  assert.equal(result.checks.citations?.score, 2);
  assert.equal(result.checks.correctness?.score, 0);
});

test("scoring detects fabricated quotes, reports errors and resists masked regressions", async () => {
  const { cases, fingerprint } = await loaded;
  const item = find(cases, "N01");
  assert.equal(item.task.kind, "qa");
  if (item.task.kind !== "qa") return;
  const expected = item.task.evidence[0];
  const passage = { document: expected.document, page: expected.page, body: expected.quote };
  const known: Observation = {
    output: {
      kind: "qa", retrieval: "hybrid", retrieved: [passage], foreignHits: 0,
      answer: { text: expected.quote, citations: [expected] },
    },
    sources: { [expected.document]: [{ ordinal: 0, page: expected.page, body: expected.quote }] },
    notes: [],
  };
  const good = scoreCase(item, known);
  const bad = structuredClone(known);
  if (bad.output?.kind !== "qa" || !bad.output.answer) throw new Error("Q&A fixture missing.");
  bad.output.answer.text = "A fictional amount absent from the document.";
  bad.output.answer.citations[0].quote = bad.output.answer.text;
  const fabricated = scoreCase(item, bad);
  assert.equal(fabricated.verdict, "fail");
  assert.equal(fabricated.critical, true);
  assert.ok(fabricated.failures.includes("Unsupported output"));
  const dropped = scoreCase(item, { ...known, error: { stage: "answer", message: "Fictional provider outage." }, output: null });
  assert.equal(dropped.verdict, "error");

  const before: RunReport = {
    schemaVersion, mode: "live", datasetFingerprint: fingerprint, pipelineFingerprint: "test",
    revision: "test", at: "2026-12-10T18:00:00Z", durationMs: 0, providerCalls: 0, cases: [good],
  };
  const outage = summarize({ ...before, cases: [dropped] });
  assert.equal(outage.total.complete, 0);
  assert.equal(outage.total.error, 1);
  assert.equal(outage.overall.count, 0);
  assert.deepEqual(outage.byDimension.filter(row => row.unmeasured).map(row => row.dimension),
    ["correctness", "retrieval", "groundedness", "citations", "completeness"]);
  const mixed = renderRun({ ...before, cases: [good, { ...dropped, id: "N02" }] });
  assert.match(mixed, /50.0% of 2 terminal results/);
  assert.match(mixed, /1 of 2 cases completed, 0 incomplete. Execution errors 1/);
  const after = { ...before, cases: [fabricated] };
  const diff = compareRuns(before, after);
  assert.ok(diff.regressions.length > 0);
  assert.deepEqual(diff.criticalIntroduced, [item.id]);
  assert.match(renderComparison(before, after), /## Regressions/);
  assert.match(renderRun(before), /100.0% of 1 completed/);
  assert.match(renderRun(before), /1 hybrid, 0 keyword-only, 0 unavailable/);
  assert.match(mixed, /Unmeasured checks\*\* 5 applicable checks/);
  const incomplete = scoreCase(item, {
    ...known, output: { kind: "qa", retrieval: "full_text", retrieved: [passage], foreignHits: 0 },
  });
  const summary = summarize({ ...before, cases: [incomplete] });
  const failedAnswer = scoreCase(item, {
    ...known, output: { kind: "qa", retrieval: "hybrid", retrieved: [passage], foreignHits: 0 },
    error: { stage: "answer", message: "Fictional provider outage." },
  });
  assert.equal(failedAnswer.verdict, "error");
  assert.equal(failedAnswer.checks.retrieval?.score, 2);
  assert.deepEqual(failedAnswer.unmeasured, incomplete.unmeasured);
  assert.equal(summary.overall.possible, 2);
  assert.equal(summary.total.complete, 0);
  assert.equal(summary.total.incomplete, 1);
  assert.ok(compareRuns(before, { ...before, cases: [incomplete] }).coverageChanges.length > 0);
  assert.throws(() => compareRuns(before, { ...after, mode: "offline" }), /same scoring version, dataset, and mode/);
  assert.throws(() => compareRuns(before, { ...after, cases: [] }), /identical case selections/);
});
