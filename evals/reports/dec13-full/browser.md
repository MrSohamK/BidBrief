# Signed-in release check · 13 December 2026

Chromium passed the [workflow](../../../tests/browser/workflow.spec.ts) on ee9c29a (28.1 s) and again after the report wording fix 5fa67c4 (25.9 s). The only temporary test change saved the existing page.pdf output to disk. The test source was restored.

- Both fictional accounts signed up and confirmed through Mailpit. Password recovery and subsequent sign-in restored access.
- The company and tender PDFs uploaded to private Storage. The signed original returned PDF bytes. A second account received 404 for both document pages. The bucket's public flag was false.
- Q&A cited tender page 2. Keyword fallback and rejection of a fictitious page 99 passed.
- Readiness marked one requirement MEETS. Verified turnover of INR 65 lakh exceeded the INR 50 lakh requirement. The [saved A4 report](readiness.pdf) cites tender page 2 and company page 1. Text extraction verified “1 extracted requirement assessed.”
- Evidence replacement, stale assessment notice, deletion and logout passed.

The isolated CLI stack ran the repository migration with PostgreSQL 17, pgvector 0.8.2, Auth, Mailpit, Storage, Kong and PostgREST. To fit rootless Docker storage, local test images were flattened and unused extensions and build files removed. The workflow used the fictional Gemini HTTP fixture as documented. The [60-case evaluation](summary.md) used real Gemini.

## Release decision

Hold. The [strict comparison](../dec13-diff/comparison.md) flags six regressions in C07. No turnover requirement was returned for the sponsor-guarantee alternative. The [isolated retry](../dec13-c07/summary.md) passed. R01 cited physical page 2 but omitted the printed-page prefix. A04 added a second grounded sentence about exemptions. Original scores are retained.
