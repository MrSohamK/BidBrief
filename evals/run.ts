import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { categories, loadDataset } from "./dataset";
import { createPipeline } from "./pipeline";
import { compareRuns, renderComparison, renderRun, schemaVersion, type RunReport } from "./report";
import { scoreCase } from "./scoring";

const usage = [
  "npm run eval -- --mode offline",
  "npm run eval -- --mode live --case N01 --case E01",
  "npm run eval -- --mode offline --category conflict --name conflict-check",
  "npm run eval -- --baseline evals/reports/baseline/results.json --latest evals/reports/latest/results.json",
  "Options: --name REPORT_DIRECTORY, --delay-ms PROVIDER_INTERVAL (default 4500), --strict, --help",
].join("\n");

async function reportDirectory(name: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(name)) throw new Error("Use a short report name containing letters, numbers, dashes, or underscores.");
  const parent = new URL("./reports/", import.meta.url);
  await mkdir(parent, { recursive: true });
  const directory = new URL(`${name}/`, parent);
  await mkdir(directory);
  return directory;
}

async function readReport(file: string): Promise<RunReport> {
  try {
    const report = JSON.parse(await readFile(file, "utf8")) as RunReport;
    if (report.schemaVersion !== schemaVersion || !Array.isArray(report.cases) || !report.cases.length ||
        typeof report.datasetFingerprint !== "string" || !["offline", "live"].includes(report.mode)) throw new Error();
    return report;
  } catch {
    throw new Error("Could not read the evaluation report. Use a generated results.json file from this scoring version.");
  }
}

async function provenance() {
  const files = [
    "../src/lib/ai.ts", "../src/lib/source-context.ts", "../src/lib/pdf.ts", "../src/lib/documents.ts", "../src/lib/analysis.ts",
    "../src/lib/matching.ts", "../src/lib/domain.ts", "../src/lib/tender-search.ts", "../supabase/migrations/202612050001_bidbrief.sql",
  ];
  const hash = createHash("sha256");
  for (const file of files) hash.update(await readFile(new URL(file, import.meta.url))).update("\0");
  const revision = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
    cwd: fileURLToPath(new URL("../", import.meta.url)), encoding: "utf8",
  }).trim();
  return { revision, pipelineFingerprint: hash.digest("hex") };
}

async function main() {
  const { values } = parseArgs({ options: {
    mode: { type: "string" }, case: { type: "string", multiple: true }, category: { type: "string", multiple: true },
    name: { type: "string" }, "delay-ms": { type: "string" }, baseline: { type: "string" }, latest: { type: "string" },
    strict: { type: "boolean" }, help: { type: "boolean" },
  } });
  if (values.help) { console.log(usage); return; }
  const at = new Date().toISOString();
  const stamp = at.replace(/[:.]/g, "-");
  if (values.baseline || values.latest) {
    if (!values.baseline || !values.latest || values.mode || values.case || values.category || values["delay-ms"]) {
      throw new Error("Supply both --baseline and --latest when comparing saved runs. Use run flags separately.");
    }
    const [baseline, latest] = await Promise.all([readReport(values.baseline), readReport(values.latest)]);
    const result = compareRuns(baseline, latest);
    const directory = await reportDirectory(values.name ?? `comparison-${stamp}`);
    await writeFile(new URL("comparison.md", directory), renderComparison(baseline, latest, result));
    console.log(`${result.improved.length} improved checks, ${result.regressions.length} regressions, ${result.coverageChanges.length} coverage changes. ${fileURLToPath(directory)}`);
    if (values.strict && (result.regressions.length || result.criticalIntroduced.length || result.coverageChanges.length)) process.exitCode = 1;
    return;
  }

  const mode = values.mode ?? "offline";
  if (mode !== "offline" && mode !== "live") throw new Error("--mode must be offline or live.");
  if (mode === "live" && !process.env.GEMINI_API_KEY?.trim()) {
    throw new Error("Live baseline blocked: GEMINI_API_KEY is missing. Load a Gemini Developer API key locally or run --mode offline.");
  }
  if (mode === "live" && (process.env.GOOGLE_GEMINI_BASE_URL || process.env.GOOGLE_GENAI_USE_VERTEXAI === "true")) {
    throw new Error("Live evaluation requires the default Gemini Developer API endpoint. Clear endpoint overrides before running.");
  }
  const delay = Number(values["delay-ms"] ?? "4500");
  if (!Number.isInteger(delay) || delay < 0 || delay > 60000) throw new Error("--delay-ms must be an integer from 0 to 60000.");
  const dataset = await loadDataset();
  const ids = new Set(dataset.cases.map(item => item.id));
  if (values.case?.some(id => !ids.has(id)) || values.category?.some(category => !categories.some(known => known === category))) {
    throw new Error("Use case IDs and category names from evals/dataset/cases.jsonl.");
  }
  const chosen = dataset.cases.filter(item => (!values.case || values.case.includes(item.id)) &&
    (!values.category || values.category.includes(item.category)));
  if (!chosen.length) throw new Error("No evaluation cases match the selection.");
  const source = await provenance();
  const directory = await reportDirectory(values.name ?? `${mode}-${stamp}`);
  const started = Date.now();
  const engine = await createPipeline(dataset.fixtures, mode, delay);
  try {
    const cases = [];
    for (const item of chosen) {
      const result = scoreCase(item, await engine.run(item));
      cases.push(result);
      console.log(`${result.id} ${result.verdict}${result.error ? ` (${result.error.stage})` : ""}`);
    }
    const report: RunReport = {
      schemaVersion, mode, at, ...source, datasetFingerprint: dataset.fingerprint,
      providerCalls: engine.providerCalls(), durationMs: Date.now() - started, cases,
    };
    await writeFile(new URL("results.json", directory), JSON.stringify(report, null, 2) + "\n");
    await writeFile(new URL("summary.md", directory), renderRun(report));
    console.log(`Saved ${cases.length} cases to ${fileURLToPath(directory)}`);
    if (values.strict && cases.some(item => item.verdict !== "pass")) process.exitCode = 1;
  } finally {
    await engine.close();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : "Evaluation could not start.");
  process.exitCode = 2;
});
