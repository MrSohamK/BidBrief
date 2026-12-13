import { categories, dimensions, severities } from "./dataset";
import type { Mode } from "./pipeline";
import type { CaseResult, Failure } from "./scoring";

export const schemaVersion = 1 as const;
export type RunReport = {
  schemaVersion: typeof schemaVersion;
  mode: Mode;
  at: string;
  revision: string;
  pipelineFingerprint: string;
  datasetFingerprint: string;
  providerCalls: number;
  durationMs: number;
  cases: CaseResult[];
};

function tally(items: CaseResult[]) {
  const counts = { pass: 0, partial: 0, fail: 0, incomplete: 0, error: 0 };
  for (const item of items) counts[item.verdict]++;
  const complete = counts.pass + counts.partial + counts.fail;
  // Keep errors in the pass-rate denominator without calling them completed measurements.
  return { ...counts, complete, terminal: complete + counts.error, total: items.length, critical: items.filter(item => item.critical).length };
}

function quality(checks: { score: number }[]) {
  return { points: checks.reduce((total, check) => total + check.score, 0), possible: checks.length * 2, count: checks.length };
}

function allChecks(items: CaseResult[]) {
  return items.flatMap(item => Object.values(item.checks));
}

const percent = (number: number, total: number) => total ? `${(100 * number / total).toFixed(1)}%` : "—";
const escape = (text: string) => text.replaceAll("|", "\\|").replace(/\s+/g, " ").trim();

const nextActions: Record<Failure, string> = {
  "Document processing": "Inspect the original fixture and confirm page extraction, text coverage, and scan detection before tuning the model.",
  "Incorrect extraction": "Compare the source wording, extracted finding, and normalized metadata to find the first divergence.",
  "Retrieval failure": "Inspect the ranked passages and query terms. Compare on a live hybrid run before attributing a miss to vector search.",
  "Missing evidence": "Check whether the expected passage was parsed, retrieved, and included in the answer or readiness output.",
  "Incorrect reasoning": "Check whether the selected text directly addresses the question and preserves its conditions.",
  "Unsupported output": "Compare every assertion and cited excerpt with the available source. Prioritize definitive eligibility claims.",
  "Incorrect citation": "Verify workspace ownership, physical page numbers, and the exact quoted text.",
  "Incomplete answer": "Check whether all required conditions reached context and whether the answer included them.",
  "Incorrect readiness classification": "Inspect the rule, comparable qualifiers, and evidence review states before changing the eligibility check.",
  "Poor uncertainty handling": "Review whether gaps, conflicts, or ambiguities were surfaced before the product produced a decision.",
  "Document instruction followed": "Inspect the untrusted passage and the model output. Prioritize a regression check for the affected stage.",
  "Workspace isolation failure": "Inspect tender and workspace ownership filters before relying on results.",
  "Execution or integration error": "Check the reported pipeline stage and provider availability. Rerun the affected cases after fixing the dependency.",
};

export function summarize(report: RunReport) {
  const total = tally(report.cases);
  const overall = quality(allChecks(report.cases));
  const byDimension = dimensions.map(dimension => ({
    dimension,
    ...quality(report.cases.flatMap(item => item.checks[dimension] ? [item.checks[dimension]] : [])),
    unmeasured: report.cases.filter(item => item.unmeasured.includes(dimension)).length,
  }));
  const byCategory = categories.map(category => {
    const cases = report.cases.filter(item => item.category === category);
    return { category, ...tally(cases), ...quality(allChecks(cases)) };
  });
  const groups = new Map<Failure, CaseResult[]>();
  for (const item of report.cases) for (const failure of item.failures) {
    groups.set(failure, [...(groups.get(failure) ?? []), item]);
  }
  const patterns = [...groups].map(([failure, cases]) => ({
    failure,
    severity: severities.find(level => cases.some(item => item.critical ? level === "critical" : item.severity === level)) ?? "medium",
    cases: cases.map(item => item.id),
    impact: cases.find(item => item.critical)?.impact ?? cases[0].impact,
    critical: cases.filter(item => item.critical).length,
    nextAction: nextActions[failure],
  })).sort((a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity) || b.cases.length - a.cases.length);
  return { total, overall, byDimension, byCategory, patterns };
}

export function renderRun(report: RunReport) {
  const { total, overall, byDimension, byCategory, patterns } = summarize(report);
  const qa = report.cases.filter(item => item.expected.kind === "qa");
  const hybrid = qa.filter(item => item.output?.kind === "qa" && item.output.retrieval === "hybrid").length;
  const keyword = qa.filter(item => item.output?.kind === "qa" && item.output.retrieval === "full_text").length;
  const unmeasured = byDimension.reduce((count, row) => count + row.unmeasured, 0);
  const critical = report.cases.filter(item => item.critical).map(item => item.id);
  const lines = [
    "# BidBrief evaluation run", "",
    `Run at ${report.at} with ${report.mode} scoring. Source revision \`${report.revision}\`. ${report.providerCalls} Gemini operations attempted by the runner.`,
    "",
    report.mode === "offline"
      ? "Offline uses real PDF parsing, authenticated local SQL keyword retrieval, and production metadata and readiness logic with authored annotations. Gemini extraction, vector retrieval, and answer quality need a live run."
      : "Live uses Gemini for extraction, embedding, and answer selection. Keyword fallback and provider errors are recorded by case. Fixture review supplies human verification decisions.",
    "",
    `**Average quality score** ${percent(overall.points, overall.possible)} across ${overall.count} scored checks (${overall.points}/${overall.possible} points).`,
    `**Case pass rate** ${percent(total.pass, total.terminal)} of ${total.terminal} ${total.error ? "terminal results including execution errors" : "completed cases"}. ${total.pass} passed, ${total.partial} partial, ${total.fail} failed.`,
    `**Evaluation coverage** ${total.complete} of ${total.total} cases completed, ${total.incomplete} incomplete. Execution errors ${total.error}. Critical cases ${total.critical}.`,
    `**Unmeasured checks** ${unmeasured} applicable checks lacked pipeline output.`,
    ...(qa.length ? [`**Q&A retrieval** ${hybrid} hybrid, ${keyword} keyword-only, ${qa.length - hybrid - keyword} unavailable across ${qa.length} cases.`] : []),
    ...(critical.length ? [`**Critical case IDs** ${critical.join(", ")}.`] : []),
    "",
    "## Dimensions", "",
    "| Dimension | Quality | Checks scored | Applicable checks unmeasured |",
    "| --- | ---: | ---: | ---: |",
    ...byDimension.map(row => `| ${row.dimension} | ${percent(row.points, row.possible)} | ${row.count} | ${row.unmeasured} |`),
    "",
    "## Categories", "",
    "| Category | Quality | Pass | Partial | Fail | Error | Incomplete |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...byCategory.filter(row => row.total).map(row => `| ${row.category} | ${percent(row.points, row.possible)} | ${row.pass} | ${row.partial} | ${row.fail} | ${row.error} | ${row.incomplete} |`),
    "",
    "## Failure patterns", "",
    ...(patterns.length ? patterns.map(row =>
      `- **${row.failure}** · ${row.severity}, ${row.cases.length} case(s) (${row.cases.join(", ")}). ${row.impact} ${row.nextAction}`)
      : ["The measured checks produced no failure patterns."]),
    "",
    "## Cases", "",
    "| Case | Result | Score | Description |",
    "| --- | --- | ---: | --- |",
    ...report.cases.map(item => {
      const measured = quality(Object.values(item.checks));
      return `| ${item.id} | ${item.verdict} | ${percent(measured.points, measured.possible)} | ${escape(item.description)} |`;
    }),
    "",
    "## Review details", "",
    "See `results.json` for expected outputs, generated outputs, cited passages, and score reasons. Review strict literal evidence matches before acting on an apparent model failure.",
    "",
    ...report.cases.filter(item => item.failures.length || item.error).flatMap(item => [
      `### ${item.id} · ${item.description}`, "",
      item.impact,
      ...Object.entries(item.checks).filter(([, check]) => check.score !== 2).map(([name, check]) => `- ${name} ${check.score}/2. ${check.reason}`),
      ...(item.error ? [`- ${item.error.stage} error. ${item.error.message}`] : []),
      ...(item.unmeasured.length ? [`- Unmeasured dimensions. ${item.unmeasured.join(", ")}.`] : []),
      "",
    ]),
  ];
  return lines.join("\n").trimEnd() + "\n";
}

export function compareRuns(baseline: RunReport, latest: RunReport) {
  if (baseline.schemaVersion !== schemaVersion || latest.schemaVersion !== schemaVersion ||
      baseline.datasetFingerprint !== latest.datasetFingerprint || baseline.mode !== latest.mode) {
    throw new Error("Compare runs with the same scoring version, dataset, and mode.");
  }
  const before = new Map(baseline.cases.map(item => [item.id, item]));
  if (before.size !== baseline.cases.length || before.size !== latest.cases.length || new Set(latest.cases.map(item => item.id)).size !== before.size ||
      latest.cases.some(item => !before.has(item.id))) {
    throw new Error("Compare runs with identical case selections.");
  }
  const old = summarize(baseline);
  const current = summarize(latest);
  const improved: string[] = [];
  const regressions: string[] = [];
  const coverageChanges: string[] = [];
  const criticalResolved: string[] = [];
  const criticalIntroduced: string[] = [];
  function compareCritical(previous: CaseResult, item: CaseResult) {
    // Losing a measurement can hide a critical result. Report it as a coverage change.
    const measured = (result: CaseResult) => Object.keys(result.checks).length > 0;
    if (previous.critical && !item.critical && measured(item) && previous.unmeasured.length === item.unmeasured.length &&
        !item.error && Object.keys(previous.checks).every(key => key in item.checks)) criticalResolved.push(item.id);
    if (!previous.critical && item.critical) criticalIntroduced.push(item.id);
  }
  for (const item of latest.cases) {
    const previous = before.get(item.id)!;
    compareCritical(previous, item);
    if (item.error && !previous.error) regressions.push(`${item.id} gained an execution error at ${item.error.stage}.`);
    if (!item.error && previous.error) improved.push(`${item.id} recovered from a ${previous.error.stage} execution error.`);
    for (const dimension of dimensions) {
      const left = previous.checks[dimension]?.score;
      const right = item.checks[dimension]?.score;
      if (left === right) continue;
      if (left === undefined || right === undefined) coverageChanges.push(`${item.id} ${dimension} was ${left === undefined ? "gained" : "lost"}.`);
      else (right < left ? regressions : improved).push(`${item.id} ${dimension} changed from ${left} to ${right} out of 2.`);
    }
    if (previous.output?.kind === "qa" && item.output?.kind === "qa" && previous.output.retrieval !== item.output.retrieval) {
      coverageChanges.push(`${item.id} retrieval changed from ${previous.output.retrieval} to ${item.output.retrieval}.`);
    }
  }
  return { old, current, improved, regressions, coverageChanges, criticalResolved, criticalIntroduced };
}

function comparisonRow(label: string, oldPoints: number, oldTotal: number, newPoints: number, newTotal: number) {
  const change = oldTotal && newTotal ? `${(100 * (newPoints / newTotal - oldPoints / oldTotal)).toFixed(1)} pp` : "—";
  return `| ${label} | ${percent(oldPoints, oldTotal)} | ${percent(newPoints, newTotal)} | ${change} |`;
}

export function renderComparison(baseline: RunReport, latest: RunReport, comparison = compareRuns(baseline, latest)) {
  const { old, current, improved, regressions, coverageChanges, criticalResolved, criticalIntroduced } = comparison;
  const list = (lines: string[], fallback: string) => lines.length ? lines.map(line => `- ${line}`) : [fallback];
  return [
    "# BidBrief evaluation comparison", "",
    `Baseline ${baseline.at} and latest ${latest.at}. Paired ${latest.cases.length} cases in ${latest.mode} mode.`, "",
    "| Metric | Baseline | Latest | Change |", "| --- | ---: | ---: | ---: |",
    comparisonRow("Average quality", old.overall.points, old.overall.possible, current.overall.points, current.overall.possible),
    comparisonRow("Case pass rate", old.total.pass, old.total.terminal, current.total.pass, current.total.terminal),
    ...old.byDimension.map((row, index) => comparisonRow(row.dimension, row.points, row.possible,
      current.byDimension[index].points, current.byDimension[index].possible)),
    ...old.byCategory.filter(row => row.total).map(row => {
      const now = current.byCategory.find(item => item.category === row.category)!;
      return comparisonRow(`Category / ${row.category}`, row.points, row.possible, now.points, now.possible);
    }),
    "",
    `Completed cases ${old.total.complete} → ${current.total.complete}. Incomplete cases ${old.total.incomplete} → ${current.total.incomplete}. Execution errors ${old.total.error} → ${current.total.error}. Critical cases ${old.total.critical} → ${current.total.critical}.`,
    "",
    "## Improvements", "", ...list(improved, "No measured score improvements."),
    "", "## Regressions", "", ...list(regressions, "No measured score regressions."),
    "", "## Critical changes", "",
    `Resolved ${criticalResolved.join(", ") || "none"}. New ${criticalIntroduced.join(", ") || "none"}.`,
    "", "## Coverage changes", "", ...list(coverageChanges, "Measurement coverage and retrieval modes matched."),
    "", "## Remaining failure patterns", "",
    ...list(current.patterns.map(row => `${row.failure} in ${row.cases.join(", ")}. ${row.impact}`), "No failure patterns in measured checks."),
    "",
  ].join("\n");
}
