# BidBrief AI evaluation

Run the internal evaluation from the BidBrief repository. Reports record what the pipeline was actually able to evaluate, so a provider outage or an offline run cannot silently count as model success.

## Run it

Use Node.js 24 and install the repository dependencies with `npm ci`.

```sh
npm run eval -- --mode offline
npm run eval -- --mode offline --case E01 --case R10
npm run eval -- --mode offline --category conflict
```

Offline mode parses synthetic PDFs with PDF.js, exercises the signed-in keyword search function in a new in-memory PostgreSQL database, and runs the production metadata and readiness rules. Authored fixture annotations stand in for model findings where those rules need input. It makes zero provider calls. Gemini extraction, vector retrieval, and answer judgement require live mode.

For a live run, use a Gemini Developer API key for development and put it in a local, Git-ignored `.env.evals` file as `GEMINI_API_KEY=...`. Then run the same selected cases or the full dataset.

```sh
node --env-file=.env.evals --conditions=react-server --import tsx evals/run.ts --mode live --case N01
node --env-file=.env.evals --conditions=react-server --import tsx evals/run.ts --mode live --name live-baseline
```

If the key is already available as an environment variable, `npm run eval -- --mode live` runs all 60 cases. Live mode uses the existing Gemini SDK calls, production prompts and citation validation. It spaces calls 4.5 seconds apart by default. Use `--delay-ms 7000` for a lower request rate if needed. The report records rate limits, other provider errors, and any keyword fallback. Each run needs only the existing dependencies and, for live mode, a key. A complete live run may take several minutes.

## What runs

- [cases.jsonl](dataset/cases.jsonl) defines 60 editable cases. It contains 20 normal, 15 edge, 10 conflict, 10 retrieval, and five adversarial cases.
- [fixtures.json](dataset/fixtures.json) contains fictional, page-numbered document text and source annotations. The runner creates PDFs in memory. It includes scans, conflicting records, physical page numbers that differ from printed numbers, and harmless instruction-like annotations.
- The Q&A path reuses BidBrief’s PDF extraction, Gemini extraction and embedding, production `bidbrief_search` SQL, and answer selection and validation. The SQL migration runs in an isolated PGlite instance. Synthetic workspaces exercise the ownership filters.
- The readiness path feeds production `finalData` and `compareRequirements` with extracted or annotated findings, plus the fixture’s review decisions and company profile. A live extraction receives a verified or rejected status only when its evidence and qualifiers match an approved source annotation.
- The runner shares production functions and SQL. Supabase Cloud uploads, browser session handling, rate limits on public routes, and print rendering stay in the application integration suites. No evaluation route or production database connection is used.

The evaluated app uses Next.js 16.5.0, TypeScript 6.0.3, PDF.js 6.5.438, Google Gen AI SDK 3.7.0, and PostgreSQL on Supabase. Gemini 3.1 Flash-Lite extracts findings and selects quote spans. `gemini-embedding-001` creates 768-dimensional vectors for keyword and cosine search with reciprocal rank fusion. The SQL migration enforces workspace ownership. Guest storage and HTTP behavior are exercised in the browser suite.

## Read the scores

Each applicable check receives **0** for failure, **1** for partial coverage, or **2** for passing. An inapplicable check contributes no points. Applicable checks that need an unavailable stage are unmeasured. A completed case passes when all its checks score 2, partially passes when its lowest score is 1, and fails when a check scores 0. A case marked **incomplete** can still show a measured failure. Execution errors are recorded at the stage where they occurred.

**Average quality** is the points earned divided by possible points across measured checks. **Case pass rate** is the number of passed cases divided by cases with a terminal verdict, including execution errors. Incomplete cases are excluded from this rate and counted separately. Always read the coverage alongside either number.

| Dimension | What it measures |
| --- | --- |
| Correctness | Accepted source spans, expected extraction or deadline, and required readiness output fields |
| Retrieval | Required passages in the ranked context and zero hits across selected test workspace boundaries |
| Groundedness | Verbatim source support for excerpts and an answer assembled from its citations |
| Citation accuracy | The intended document, physical PDF page, and exact underlying text |
| Completeness | Coverage of the required conditions, findings, or company evidence |
| Uncertainty | Abstention, unreadable input, unresolvable dates, and inconclusive readiness cases |
| Classification | Exact readiness label compared with the expected label |

Expected passages and readiness decisions are human-authored. The scorer uses strict evidence spans so its decisions can be audited. Use `results.json` to review questionable cases. Check whether an alternative excerpt supports the same claim, whether the answer carries every material exception, and whether the outcome could mislead a bidder. Record reviewer decisions with the case ID, source page, reasoning, and any revised expectation. If the fixture or expectation changes, start a new baseline. The report covers outputs returned by the application functions. It cannot show raw model candidates that the application discarded.

Critical findings include workspace leakage, fabricated evidence, document instructions surfaced as authoritative, and definitive readiness decisions from insufficient or conflicting evidence. The report sorts failure patterns by severity and frequency and explains the affected user decision.

## Compare over time

Each run writes `results.json` and `summary.md` to `evals/reports/<run-name>/`. Pass `--name` to choose the directory. Generated runs are ignored by Git unless explicitly curated. Keep the raw results with the report if you want to reproduce a comparison.

```sh
npm run eval -- --baseline evals/reports/baseline-offline/results.json \
  --latest evals/reports/after-dotted-deadline/results.json \
  --name compare-deadlines --strict
```

Use the same mode, dataset fingerprint, scoring version, and case selection. Comparison reports changes in aggregate scores, individual dimensions and cases, critical cases, and measurement coverage. With `--strict`, a comparison exits 1 for a score regression, a new critical case, or changed coverage. A strict individual run exits 1 for any result other than a pass. Setup errors, including a missing live key, exit 2.

## Recorded results

- [Offline baseline](reports/baseline-offline/summary.md) · 60 cases attempted. The 26 completed cases passed, 34 needed live-model checks, and two measured checks failed.
- [Offline rerun](reports/after-dotted-deadline/summary.md) and [comparison](reports/dotted-deadline-comparison/comparison.md) · Accepted explicitly marked dotted clock times such as `3.30 PM IST` while keeping ambiguous times unset. R10 improved from 0 to 2 with no measured regression. R05 remains a keyword paraphrase miss and needs a live hybrid run for diagnosis.
- **Live baseline** · Attempted in this workspace. The runner stopped at preflight because `GEMINI_API_KEY` was unavailable. There is no measured live Gemini quality score, including for adversarial answer behavior.

Start live with N01, R05, R10, and the adversarial category. Review their context and citations before running all 60 cases. To get a live baseline from before the deadline fix, run the evaluator at [the pre-fix commit](https://github.com/MrSohamK/BidBrief/commit/ed6e8b8).

```sh
eval_env_file="$PWD/.env.evals"
git worktree add --detach ../bidbrief-pre-fix ed6e8b8
(
  cd ../bidbrief-pre-fix
  npm ci
  node --env-file="$eval_env_file" --conditions=react-server --import tsx evals/run.ts --mode live --name live-baseline
)
node --env-file="$eval_env_file" --conditions=react-server --import tsx evals/run.ts --mode live --name live-latest
npm run eval -- --baseline ../bidbrief-pre-fix/evals/reports/live-baseline/results.json \
  --latest evals/reports/live-latest/results.json --strict
```
