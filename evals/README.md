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

For live runs the runner reads `process.env.GEMINI_API_KEY`. In Codex Cloud configure the runtime variable in environment settings and allow HTTPS access to `generativelanguage.googleapis.com`. No credential file is needed. On Node 24.5+ use the managed proxy for the smoke test. Check the N01 result, retrieval mode, citations and provider notes before starting the full run.

```sh
NODE_USE_ENV_PROXY=1 npm run eval -- --mode live --case N01 --strict
NODE_USE_ENV_PROXY=1 npm run eval -- --mode live --name live-baseline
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

**Average quality** is the points earned divided by possible points across measured checks. **Case pass rate** is the number of passed cases divided by cases with a terminal verdict, including execution errors. Incomplete cases are excluded from this rate and counted separately. Only pass, partial and fail count as completed measurements. An error leaves unreached checks unmeasured and retains any already scored checks. Always read the coverage alongside either number.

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

The summary counts measured and unmeasured checks and shows how many Q&A cases used hybrid search, keyword fallback, or reached neither. Each failure includes its score reason and any unmeasured dimensions. Critical case IDs appear in the header for triage.

```sh
npm run eval -- --baseline evals/reports/baseline-offline/results.json \
  --latest evals/reports/after-dotted-deadline/results.json \
  --name compare-deadlines --strict
```

Use the same mode, dataset fingerprint, scoring version, and case selection. Comparison reports changes in aggregate scores, individual dimensions and cases, critical cases, and measurement coverage. With `--strict`, a comparison exits 1 for a score regression, a new critical case, or changed coverage. A strict individual run exits 1 for any result other than a pass. Setup errors, including a missing live key, exit 2.

## Recorded results

### December 13 release verification

**[Full release run](reports/release-confirmed/summary.md)** · 60 passes, zero partial passes, failures, execution errors or unmeasured checks. One run scored 594/594 points over 297 checks. All 28 Q&A cases used hybrid retrieval. The [strict comparison](reports/release-confirmed-diff/comparison.md) with the saved December 12 benchmark reports no regressions and no new critical cases. [Raw output](reports/release-confirmed/results.json)

The full run evaluated application code at `04bd93d`, released in PR #10. A production guest check later found that a project exclusion could appear twice when Gemini had also marked it as a disqualification. [PR #11](https://github.com/MrSohamK/BidBrief/pull/11) retains the existing risk entry and skips the duplicate. The [targeted live rerun](reports/exclusion-followup/summary.md) on `c64a0d0` passed all seven project and exclusion cases, covering 37 checks. This follow-up is separate from the 60-case run.

- [First release check](reports/dec13-full/summary.md) · 57 passes, one partial pass and two failures. The [comparison](reports/dec13-diff/comparison.md) identified C07 as a new critical miss. A separate retry passed. The original verdict stands.
- [First stabilization run](reports/release-live/summary.md) · 59 passes and one failure. [C07, R01 and A04 passed](reports/release-live-diff/comparison.md). A turnover minimum with an explicit alternative now stays available for manual review even when extraction omits the clause or stops early. Answers preserve adjacent printed page labels and join adjacent excerpts only when the joined text occurs in one source chunk on the same physical page.
- [C06 evidence](reports/release-live/results.json) · The model extracted “road” from one register and “road projects” from the other. Matching dropped the larger count and wrongly returned **DOES NOT MEET**. BidBrief now checks the exact completion phrase in the cited text before expanding a short scope. Replaying the two saved records returns **NEEDS VERIFICATION** with both sources. Distinct scopes such as rural road projects remain separate.
- [After the scope fix](reports/verified-live/summary.md) · 58 passes and two extraction errors. Gemini was temporarily unavailable for N16 and E04. All 287 measured checks passed. The [two-case retry](reports/verified-retry/summary.md) passed all 10 previously unmeasured checks. These are separate runs.
- [Next full run](reports/production-candidate/summary.md) · 57 passes, three failures, zero execution errors. [Comparison with the December 12 benchmark](reports/production-comparison/comparison.md) found no new regressions. N16 and E08 returned manual review because the quoted project minimum also included an exclusion. E12 kept an invalid date unset but missed its evidence.
- [Browser verification](reports/dec13-release/browser.md) · The guest and signed-in workflows passed, including the [PDF export](reports/dec13-release/readiness.pdf).
- [Offline rerun](reports/confirmed-offline/summary.md) · All 164 measured checks passed. [Strict comparison](reports/confirmed-offline-diff/comparison.md) found no regressions or coverage changes. The remaining 133 checks require live Gemini.

For explicit project minima followed by a separate exclusion, the report now assesses the numeric count independently and shows the exclusion for review. A passing count alone does not establish eligibility. A documented numeric submission deadline that fails calendar validation can be shown with its source even if Gemini skips it. No valid cutoff is inferred from an impossible date.

The cases and scoring rules are unchanged. The pipeline fingerprint now includes the new source-context helper. The model can vary between runs. Always check the report against the original documents before making a bid decision.

### Earlier runs

- [Shipping offline baseline](reports/ship-before/summary.md), [rerun](reports/ship-after/summary.md), and [strict comparison](reports/ship-comparison/comparison.md) · Both runs selected all 60 cases. All 164 offline checks passed in both runs, with 26 completed cases and 34 requiring live-model checks. Separate regression tests cover compact `3 PM IST` cutoffs, foreign time zones, and multiple quoted cutoffs on the same date. Conflicting quotes stay visible and the tender and report request review.
- [Offline baseline](reports/baseline-offline/summary.md) · 60 cases attempted. The 26 completed cases passed, 34 needed live-model checks, and two measured checks failed.
- [Offline rerun](reports/after-dotted-deadline/summary.md) and [comparison](reports/dotted-deadline-comparison/comparison.md) · Accepted explicitly marked dotted clock times such as `3.30 PM IST` while keeping ambiguous times unset. R10 improved from 0 to 2 with no measured regression. At that stage R05 remained a keyword paraphrase miss.
- [Keyword fallback baseline](reports/cloud-offline-before/summary.md), [rerun](reports/cloud-offline-after/summary.md) and [comparison](reports/cloud-offline-comparison/comparison.md) · R05 retrieval improved from 0/2 to 2/2 by searching related workmanship and defect liability terms when embeddings are unavailable. The source uses “defect liability period” on page 4. The question uses “workmanship guarantee”. A retrieved clause alone cannot establish that the terms have identical legal scope. All 26 completed offline cases passed in both runs. The other 34, including R05, remain incomplete.
- [Live baseline](reports/live-before/summary.md) · After Cloud network access was enabled, N01 passed the smoke test with a page 2 citation and hybrid retrieval. The full baseline had 50 passes, nine failures and one execution error. N11 retrieval was measured but the answer operation failed. The targeted rerun recovered it. The provider error does not establish a product defect.

### Review notes for the December live runs

The runs used the same synthetic dataset and scoring rules. The checkout revision stayed at `b920172` while the working files changed. Use the pipeline fingerprints in the reports to distinguish runs. The live baseline already includes the earlier offline fixes for keyword fallback and completeness checks. The runner shares a document's extraction across cases within a run, so multiple failures can come from one finding.

| Cases | What the original evidence showed | Action |
| --- | --- | --- |
| N14, N15 | The amounts and years were correct. Extra turnover fields prevented the simulated reviewer from accepting the records. | Clarified the fields used for turnover. The evaluator still requires all approved qualifiers. |
| N16, E05, E08, C06 | Equivalent FY phrases differed. In a subsequent run, “completed road projects” and “road projects” failed to match. This lost citations and could hide conflicting records. | Restore source-backed FY wording and separate completion from the work type. Check the original quote for count and completion. |
| N17 | The requirement omitted the registration type and the company identifier contained a number instead of its type. | Distinguish registration type from number while retaining validity checks. |
| N19 | The value lost the 3 PM IST clock on page 3, so the deadline defaulted to the end of the day. | Check the time in the cited text as well as the extracted value. |
| E12 | The invalid calendar date stayed unset but the printed deadline was missing from the findings. | Request the printed text even when its date is impossible. Keep calendar validation. |
| R01 | The correct manufacturer authorisation clause appeared on physical page 2. The quote omitted the prefix “Printed page 91.” required by the reference. | Keep the automated verdict and flag literal span matching for review. No expectation changed. |

An initial ten-case rerun had eight passes. E08 still needed review and R01 failed. The following full run had 55 passes, one partial and four failures. Its E05 regression and C06 partial result motivated the project scope change. The valid comparison is between full runs with identical case selections. Model responses can vary between runs.

### December 12 reference run and targeted follow-up

[Full results](reports/live-final/summary.md) · [Baseline comparison](reports/live-comparison/comparison.md) · [Eight-case follow-up](reports/live-followup/summary.md)

The December 12 reference run completed 60 cases with 54 passes, five failures and one partial. All 28 Q&A cases used hybrid search. The quality score rose from 94.0% to 96.6% of measured points. N11 gained four previously unavailable answer checks, so the two quality scores have different denominators. Strict comparison flagged R09 classification and A04 correctness and citations as regressions.

- N16, E08 and R09 returned **Needs Verification**. On page 2 the tender excludes ongoing or subcontracted projects. Gemini included this sentence in the minimum project clause. The matching rule correctly avoided deciding automatically in the presence of additional conditions. The fixture expects an automatic decision from count, scope and period alone. A reviewer should check the subcontracting condition before accepting a positive result.
- R09 showed an unrelated bridge record for a road requirement. After the full run, the review path began filtering explicitly disjoint project scopes. Replaying the same evidence returned **Not Provided** with no bridge citation. Word matching may still miss synonyms. Missing and ambiguous evidence must remain inconclusive.
- E12 left the impossible date unset but omitted the printed finding. The targeted rerun retained it. Extraction of invalid dates remains variable.
- R01 retained the strict page-label failure. A04 on page 1 returned the correct deposit and a separate, exact quote stating that no exemption was specified. The reference accepts only the deposit sentence. A04 received partial credit. Neither finding warrants inserting irrelevant text or suppressing supported context to improve a score.

The follow-up reran every non-pass plus E05 and C06. Seven passed and R01 failed. Gemini again separated the project count from the exclusion sentence, so changes in the project results cannot be attributed solely to code. These eight results are separate from the full-run figures. All cases use synthetic records and local database policies. The scores do not measure performance on arbitrary real tenders or a deployed workspace.

Start live with N01, R05, R10, and the adversarial category. Review their context and citations before running all 60 cases. To get a live baseline from before the deadline fix, run the evaluator at [the pre-fix commit](https://github.com/MrSohamK/BidBrief/commit/ed6e8b8).

```sh
export NODE_USE_ENV_PROXY=1
git worktree add --detach ../bidbrief-pre-fix ed6e8b8
(
  cd ../bidbrief-pre-fix
  npm ci
  npm run eval -- --mode live --name live-baseline
)
npm run eval -- --mode live --name live-latest
npm run eval -- --baseline ../bidbrief-pre-fix/evals/reports/live-baseline/results.json \
  --latest evals/reports/live-latest/results.json --strict
```
