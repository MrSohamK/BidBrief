# BidBrief

BidBrief is a tender intelligence workspace for Indian MSMEs. Extract cited requirements from tender PDFs, compare them with verified company evidence, and generate bid-readiness reports. Company documents are stored in a private library.

[Live app](https://bidbrief-alpha.vercel.app/) · [Browser-based setup guide](docs/SETUP.md) · [Project history](docs/PROJECT_HISTORY.md)

## Try it as a guest

Choose **Continue as guest** on the sign-in or sign-up screen, or open the [guest workspace](https://bidbrief-alpha.vercel.app/demo) directly. Create a company profile, upload your own PDFs, ask questions with page citations, and run and print a readiness report in the regular workspace. BidBrief keeps guest PDFs and workspace data in the current tab’s memory. Reloading, closing the tab, or ending the session clears the workspace. Gemini receives extracted text and questions during analysis, as in the signed-in workflow. Sign in if you want to keep your work.

## Workflow

1. Sign up, confirm your email, and create a company profile.
2. Upload a fictional company PDF, start analysis, and verify the extracted facts against their cited pages.
3. Upload a public tender PDF and run its analysis.
4. Open **Ask tender**. BidBrief retrieves passages from the selected tender and displays verbatim excerpts with PDF page numbers. It abstains when it cannot validate a supporting excerpt.
5. Open **Bid readiness** and run the comparison. Review the four outcomes and open the report. Use **Print / save PDF** to export it.

## Architecture

- Next.js App Router, TypeScript, Tailwind CSS, and accessible custom components.
- Supabase Auth with server-rendered sessions, private Storage, PostgreSQL, and Row Level Security. Authenticated browser uploads go straight to Storage. The backend uses the signed-in session and a publishable key. Apply the [database migration](supabase/migrations/202612050001_bidbrief.sql) when setting up a new Supabase project.
- PDF.js extracts numbered pages. Chunked extraction uses the Gemini Developer API and the official Google GenAI SDK. Gemini 3.1 Flash-Lite returns structured findings. The server verifies each quote against the claimed PDF page before storing it.
- Gemini Embedding 001 produces normalized 768-dimensional vectors. Retrieval ranks keyword and vector matches from the selected tender with reciprocal rank fusion. If embeddings are unavailable, PostgreSQL full-text retrieval is used and labelled in the workspace. Answers use at most eight retrieved chunks.
- Checkpointed processing preserves completed work between requests. Each call claims a short database lease. Continue with **Resume analysis** after leaving the page, a timeout, or a quota error.
- Readiness checks are deterministic. Explicit thresholds for a comparable financial year or project scope can be assessed from verified evidence. Ambiguous clauses, exemptions, conflicts, and qualifications requiring judgment need review. A low project count becomes **DOES NOT MEET** only when the supported record is explicitly complete. Reports become stale when company evidence changes.

## Limits and data handling

The MVP accepts text PDFs of up to 10 MB and 120 pages with up to 480 searchable chunks per PDF. Workspaces support up to 50 tender PDFs and 50 company PDFs. Image-only scans need an OCR-processed replacement. Review pages flagged as having little extractable text. App limits are eight questions, 30 processing requests, 12 document registrations, and 10 comparisons per user per minute. The provider may impose stricter project-wide limits. PDF parsing and evidence extraction are designed for short, supervised batches. Leave the tender or document page open while analysis runs.

Use public tenders and fictional company PDFs for development. Gemini’s unpaid services may use submitted content to improve Google products, subject to regional terms. Team accounts, OCR, private production AI hosting, and legal certification are outside this MVP. Final eligibility is determined by the issuing organisation.

## Cloud development and verification

Use Node.js 24 and the lockfile. With the environment variables absent, the application displays setup instructions and disabled data-entry controls.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run test:db
npm run build
npm run test:browser
```

`npm run test:db` applies the production migration to an embedded PostgreSQL instance with pgvector and minimal Supabase role and Storage definitions. The browser smoke suite checks setup, navigation, and the guest upload workflow with a fictional Gemini HTTP fixture. For the complete browser workflow, start a disposable Supabase CLI stack in Cloud, apply the migration, keep email confirmation enabled and permit `http://127.0.0.1:3100/auth/callback**`. Use the stack’s API URL and publishable or local anonymous key. Install Playwright Chromium or set `BIDBRIEF_CHROMIUM` to an installed compatible Chromium executable.

```sh
BIDBRIEF_E2E=1 NEXT_PUBLIC_SUPABASE_URL=<test-api-url> NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<test-publishable-key> npm run test:browser -- workflow.spec.ts
```

The full test uses real Supabase Auth, Mailpit, Storage, PostgREST, and pgvector. An HTTP fixture supplies clearly fictional Gemini responses to the official SDK. The fixture runs only for the automated workflow. `BIDBRIEF_MAILPIT` defaults to `http://127.0.0.1:54324`.

[Supabase Next.js guide](https://supabase.com/docs/guides/auth/server-side/nextjs) · [Gemini models](https://ai.google.dev/gemini-api/docs/models) · [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) · [Gemini embeddings](https://ai.google.dev/gemini-api/docs/embeddings)
