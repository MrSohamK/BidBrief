# BidBrief browser checks · 13 December 2026

Chromium passed both guest and setup tests in 20.9 seconds and the [signed-in workflow](../../../tests/browser/workflow.spec.ts) in 24.2 seconds on the build from [f6e0d68](https://github.com/MrSohamK/BidBrief/commit/f6e0d68).

| Check | Observed result |
| --- | --- |
| Sign-up and confirmation | Two fictional accounts confirmed via Mailpit in their own browser contexts. |
| Login and recovery | A password reset followed by a new login restored access to the saved tender. |
| Document security | The local storage bucket was private. A signed URL returned PDF bytes. A second user received 404 for the original tender and company document pages. |
| Q&A | The turnover answer cited tender page 2. Keyword fallback worked. The app refused an unsupported answer and omitted the fictitious page 99. |
| Readiness | Verified turnover of INR 65 lakh exceeded the INR 50 lakh threshold. The summary showed MEETS. Replacing company evidence marked the result stale. |
| [Saved report](readiness.pdf) | Three A4 pages. Text extraction confirmed the singular requirement count, tender page 2, company page 1 and the turnover comparison. |
| Guest isolation | The guest uploaded fictional PDFs, verified evidence, received a cited answer and exported a report. Reloading cleared the workspace. |

These checks ran with the documented fictional Gemini HTTP fixture. A separate 60-case evaluation used real Gemini. The signed-in suite used an isolated Supabase CLI stack with Auth, Mailpit, Storage, PostgREST and PostgreSQL 17 with pgvector 0.8.2. The repository migration ran unchanged. To fit the local Docker disk limit, some images used a single layer with unused build tools and optional extensions removed. The local stack was stopped and its disposable data discarded. No production accounts or documents were used.
