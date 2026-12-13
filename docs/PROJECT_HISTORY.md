# BidBrief project history

This is the repository’s record of project decisions and outcomes. Update it when a session changes the product or resolves an open decision so the next session can resume from the repository.

## Product and deployment

BidBrief helps Indian MSMEs decide whether they are ready to bid on a tender. It extracts requirements and metadata from PDFs, answers questions with cited excerpts, compares requirements against reviewed company records, and produces printable reports. The portfolio site uses [bidbrief-alpha.vercel.app](https://bidbrief-alpha.vercel.app/). See the [README](../README.md) and the [deployment setup](SETUP.md) for environment variables, limits, and verification commands.

## Code map

| Area | Where to start |
| --- | --- |
| Signed-in workspace and account screens | `src/app/(workspace)`, `src/app/(auth)`, `src/app/auth/callback` |
| Sessions and workspace boundaries | `src/proxy.ts`, `src/lib/supabase.ts`, `src/lib/workspace.ts`, `src/lib/http.ts` |
| User data, access policies, and private uploads | `supabase/migrations/202612050001_bidbrief.sql`, `src/app/api/documents`, `src/components/document-controls.tsx` |
| Resumable PDF parsing, extraction, and indexing | `src/app/api/process`, `src/lib/pdf.ts`, `src/lib/documents.ts`, `src/lib/ai.ts` |
| Tender-scoped Q&A and evidence verification | `src/app/api/chat`, `src/app/api/verify`, `src/lib/ai.ts` |
| Deterministic readiness rules and reports | `src/app/api/match`, `src/lib/matching.ts`, `src/components/readiness.tsx` |
| Guest entry and temporary workspace | `src/app/demo/route.ts`, `src/components/guest-context.tsx`, `src/lib/guest-workspace.ts`, `src/app/api/guest` |

## 13 December 2026 · Production guest check

- Verified the public login, guest dashboard, turnover alternative, embeddings, printed and physical page citation, project minimum and invalid date on the PR #10 deployment. A fictional project exclusion appeared twice when Gemini already classified it as a disqualification. [PR #11](https://github.com/MrSohamK/BidBrief/pull/11) keeps that standalone risk and prevents a second copy. The [targeted rerun](../evals/reports/exclusion-followup/summary.md) passed all seven cases and 37 checks. Build, lint, types, 28 tests, database checks and both guest/setup browser tests passed.

## 13 December 2026 · Release verification and deployment

- [Pull request #10](https://github.com/MrSohamK/BidBrief/pull/10) preserves conditional turnover clauses, printed pagination, adjacent citations, conflicting project registers and invalid numeric submission dates. Explicit project counts and separate exclusions get distinct decisions. Reanalyse earlier documents and rerun readiness to refresh stored findings. No database migration was required.
- [Final Gemini comparison](../evals/reports/release-confirmed-diff/comparison.md) recorded 60 of 60 passes, all 297 checks measured, no critical cases and no regressions. The original cases and scoring assertions are unchanged. [Earlier runs and limitations](../evals/README.md)
- Production build, lint, TypeScript, 28 automated tests, database isolation, 164 offline checks and [three browser tests](../evals/reports/dec13-release/browser.md) passed. The signed-in workflow used disposable local Supabase and the documented Gemini fixture. Retain human review of eligibility conditions and original evidence.

## 13 December 2026 · Release checks on ee9c29a

- [Live comparison](../evals/reports/dec13-diff/comparison.md) recorded 57 passes, 1 partial, 2 failures and no unmeasured checks. Hold for critical C07 (passed a separate retry) and persistent R01. No scoring changes.
- [Signed-in Chromium workflow](../evals/reports/dec13-full/browser.md) passed before and after 5fa67c4 corrected singular wording in the saved readiness report.

## 13 December 2026 · Shipping review

- Reproduced dropped compact IST times and conflicting cutoffs collapsed by metadata deduplication. The tender and PDF report now surface unresolved deadlines with original evidence. Reanalysis applies the new cutoff logic to existing tender files.
- Added evaluation coverage and retrieval-mode totals to the summary. Kept the original dataset and strict evidence assertions. A fresh full live run still needs a development Gemini key. The last full saved live benchmark remains 54 passes, one partial and five failures out of 60.
- The shipping offline comparison ran the same 60 cases on both revisions. Both scored 328/328 over 164 measured checks and completed 26 cases. Strict comparison found no regressions or coverage changes. [Shipping comparison](../evals/reports/ship-comparison/comparison.md)
- Verified the deployed guest API with two fictional PDFs. Live Gemini returned extracted findings, 768-dimensional embeddings and a page 2 citation. The production payloads supported the expected readiness decision in a local comparison. [Evaluation guide](../evals/README.md)

## 12 December 2026 · Evaluation coverage and evidence review

- After Cloud access was configured, the live N01 smoke test passed. Three full Gemini runs recorded 50, 55 and 54 passes. The last had five failures and one partial. The evaluator separates execution errors from completed cases and lists unmeasured checks. [Comparison](../evals/reports/live-comparison/comparison.md)
- Keyword fallback searches related workmanship warranty and defect liability terms. R05 retrieval improved from 0/2 to 2/2 offline. Both runs completed 26 cases with 34 incomplete. [Paired reports](../evals/reports/cloud-offline-comparison/comparison.md)
- Preserved printed submission times, clarified extraction fields and normalized source-backed project scopes and periods. A negative project-count decision needs an explicit total. Ambiguous or partial records require review. A final change filtered unrelated scopes during review. [Targeted follow-up](../evals/reports/live-followup/summary.md) passed seven of eight. Review the remaining extraction variability, exclusion clauses and strict evidence spans in the [evaluation notes](../evals/README.md).
- Release review added safeguards against partial day matches and ambiguous times, and sends negated or revoked registrations to manual review. Verified 20 automated tests, database checks, lint, types, production build and two Chromium tests with local fixtures. The offline comparison had no regressions. Live Gemini cases N17, N19, C08 and R10 passed on the release candidate. No database or secret changes were required.

## 10 December 2026 · AI evaluation engine

- Added a 60-case synthetic evaluation suite covering PDF parsing, signed-in retrieval, Gemini Q&A and extraction, and readiness. The runner uses a local ephemeral database. [Evaluation guide](../evals/README.md)
- Saved an offline baseline and paired rerun. A targeted deadline parser fix accepts explicit dotted PM or AM times. The measured keyword-only paraphrase miss remains open for live hybrid testing. [Comparison](../evals/reports/dotted-deadline-comparison/comparison.md)
- A live baseline was blocked at preflight by missing local Gemini credentials. Offline results cover measurable functions and authored source annotations.
- Verified lint, type checking, 14 unit and integration tests, the database suite, and two browser tests. The evaluator commit preserves the pre-fix production pipeline for future live comparison. [Pre-fix commit](https://github.com/MrSohamK/BidBrief/commit/ed6e8b8)

## 9 December 2026 · Product documents at the repository root

- Moved the four case study PDFs to the root with underscore-separated filenames. Added direct links near the top of the [README](../README.md#product-documentation), which explains the implemented alpha and proposed launch work.
- Preserved the original PDF bytes. Application source, configuration, dependencies, tests, and migrations were carried forward intact.

## 9 December 2026 · Product management case study

- Originally added the four supplied PDFs under `docs/product/` with their original contents. The README links the case study and distinguishes the working alpha from proposed research, launch, and growth work. [Case study pull request](https://github.com/MrSohamK/BidBrief/pull/6)
- Verified that the live app supports guest access and that signing up is for keeping work across sessions. The change is limited to documentation.

## 6 December 2026 · Portfolio documentation

- The GitHub README now leads with the guest link and explains the PDF upload, review, Q&A, and report workflow in plain language. Technical setup and verification commands remain in the setup guide.
- Verified that the live Vercel site opens the original empty workspace for guests and keeps saved-workspace API access separate.

## 6 December 2026 · Temporary guest workspace

- The portfolio owner wanted guests to use the original workspace with their own PDFs. The shared views now support an empty guest session with the same dashboard, company profile, uploads, document review, tender Q&A, and printable readiness reports.
- Guest files, extracted data, company details, and history live in tab memory. PDF parsing runs in a browser worker. Only text excerpts and questions go through the guest analysis route to Gemini. The guest flow creates no Supabase users, storage objects, or workspace records.
- Reloading or leaving clears the session data. The guest entry URL still works and opens the original dashboard. Guests create a company profile before uploading, as in the signed-in workflow. Explicitly entering guest mode hides any signed-in workspace, and ending guest mode leaves the existing login intact.
- Production build, TypeScript, lint, unit and database suites, and a Chromium workflow with uploaded PDFs passed. The Chromium test checks cited answers, readiness, PDF export, isolation between tabs, and clearing on reload.

## 6 December 2026 · Initial guest demo and GitHub description

- Recruiters needed a way to try the portfolio site without signing up or confirming an email. **Continue as guest** opens `/demo` from both account entry screens. The demo uses a fictional company and tender, cited example questions, and the production readiness rules. Guests can print the sample report. Uploads, saved work, and free-form Q&A belong to signed-in workspaces.
- Guest screens use fixtures in the repository. They run independently of Supabase and Gemini. The demo needs no account, session, or database migration.
- The README introduction describes the target audience and the PDF-to-readiness workflow. GitHub’s About description requires repository administration permission beyond the connected integration’s access. This log and its `AGENTS.md` entry provide continuity across Codex sessions.
- The production build, lint, TypeScript, unit tests, database isolation tests, and Chromium guest workflow passed.

## 5 December 2026 · MVP merged

- The first release included Supabase email auth and row-level workspace isolation, private PDF uploads, resumable Gemini extraction, tender-scoped hybrid retrieval, evidence verification, and readiness reporting. The extraction pipeline validates quotes against numbered PDF pages before storing them. The readiness engine uses comparable verified evidence and sends ambiguous clauses for review. [MVP pull request](https://github.com/MrSohamK/BidBrief/pull/1)
