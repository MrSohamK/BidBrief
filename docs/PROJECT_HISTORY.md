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
| Public guest workspace | `src/app/demo`, `src/lib/demo.ts`, `src/components/demo-controls.tsx` |

## 6 December 2026 · Guest access and GitHub description

- Recruiters needed a way to try the portfolio site without signing up or confirming an email. **Continue as guest** opens `/demo` from both account entry screens. The demo uses a fictional company and tender, cited example questions, and the production readiness rules. Guests can print the sample report. Uploads, saved work, and free-form Q&A belong to signed-in workspaces.
- Guest screens use fixtures in the repository. They run independently of Supabase and Gemini. The demo needs no account, session, or database migration.
- The README introduction describes the target audience and the PDF-to-readiness workflow. GitHub’s About description requires repository administration permission beyond the connected integration’s access. This log and its `AGENTS.md` entry provide continuity across Codex sessions.
- The production build, lint, TypeScript, unit tests, database isolation tests, and Chromium guest workflow passed.

## 5 December 2026 · MVP merged

- The first release included Supabase email auth and row-level workspace isolation, private PDF uploads, resumable Gemini extraction, tender-scoped hybrid retrieval, evidence verification, and readiness reporting. The extraction pipeline validates quotes against numbered PDF pages before storing them. The readiness engine uses comparable verified evidence and sends ambiguous clauses for review. [MVP pull request](https://github.com/MrSohamK/BidBrief/pull/1)
