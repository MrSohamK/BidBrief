# Set up BidBrief in your browser

You can complete this from a Windows browser. Keep secret values in the provider dashboards. The GitHub repository must contain the BidBrief branch before you import it into Vercel.

## 1. Create a free Supabase project

1. Open the Supabase dashboard and choose **New project**. Select an organisation on the **Free** plan. Enter `BidBrief`, select a region near your intended test users, and set a database password in the form. Save the password privately.
2. Wait until the project is ready. Open **SQL Editor → New query**.
3. In GitHub, open [the full migration](../supabase/migrations/202612050001_bidbrief.sql). Copy the entire file from **Raw**, paste it into the new SQL query, and select **Run** once. If the editor reports an error, keep the exact error message and stop before rerunning the script.
4. In Supabase, open **Connect** or **Settings → API Keys**. Copy the project URL, which looks like `https://your-project.supabase.co`, and the **Publishable key**, which starts with `sb_publishable_`. These go into Vercel in step 3.

[Supabase dashboard](https://supabase.com/dashboard) · [Supabase API key guide](https://supabase.com/docs/guides/api/api-keys)

## 2. Create a Gemini Developer API key

1. Open **API Keys** in Google AI Studio and select **Create API key**.
2. Select a project eligible for the unpaid Gemini Developer API. Keep billing disabled. Free-tier availability and quota vary by project and country.
3. Copy the key into `GEMINI_API_KEY` in the Vercel dashboard when you reach the next step. Keep this key out of chat, GitHub, and browser-side code.
4. BidBrief requests `gemini-3.1-flash-lite` and `gemini-embedding-001`. Verify your project offers both models on the free tier. If the embedding endpoint is unavailable, Q&A falls back to keyword retrieval.

[Google AI Studio API keys](https://aistudio.google.com/apikey) · [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) · [Google terms for unpaid services](https://ai.google.dev/gemini-api/terms)

## 3. Configure Vercel and deploy

1. Open **Add New → Project** in Vercel. Import the BidBrief GitHub repository. Use Vercel Hobby for a personal, non-commercial portfolio preview, subject to its usage limits.
2. Confirm the **Next.js** framework preset and Node.js 24. If the BidBrief changes are on the feature branch, use that branch for a Preview Deployment. Keep your production branch settings unchanged unless you intend to deploy from another branch.
3. In **Environment Variables**, enter the names and values below. Select **Preview** for a feature-branch preview or **Production** for a production deployment. Add them before deploying that environment. Keep the Gemini variable server-side.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable key |
| `GEMINI_API_KEY` | The private key from Google AI Studio |
| `NEXT_PUBLIC_APP_URL` | The stable HTTPS origin for this BidBrief deployment |

4. Deploy once if you need to locate the stable HTTPS URL. From **Deployments**, copy the stable project URL or the persistent branch URL. Edit `NEXT_PUBLIC_APP_URL` to match the URL users will open, then **Redeploy**. Public Next.js variables are included at build time.
5. In Supabase go to **Authentication → URL Configuration**. Set **Site URL** to the same origin without a trailing slash. Under **Redirect URLs**, add its callback URL with the query wildcard, for example `https://bidbrief-example.vercel.app/auth/callback**`. Use your actual origin and keep redirects limited to trusted deployments.
6. Verify the deployed app by signing up and opening the confirmation link in the browser where you signed up. Supabase’s default email service has recipient and rate restrictions. If it rejects your test address, use an email eligible under the default service or configure your own SMTP in the Supabase dashboard.
7. Save a fictional company profile, upload a fictional company PDF and public tender PDF, and choose **Start analysis** for each. Verify a fact, ask a tender question, run the readiness check, and print the report to PDF.

[Vercel import guide](https://vercel.com/docs/getting-started-with-vercel/import) · [Vercel environment variables](https://vercel.com/docs/environment-variables) · [Vercel Hobby limits](https://vercel.com/docs/plans/hobby) · [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

## Troubleshooting

| What you see | What to check |
| --- | --- |
| Workspace setup required | Verify both public Supabase variables are set for the active deployment environment, then redeploy. |
| Account link expired or opens the wrong domain | Match the Vercel origin, Supabase **Site URL**, and redirect allowlist. Request a new link and open it in the same browser. |
| PDF upload or profile save fails | Confirm the migration ran successfully and the private `bidbrief-pdfs` bucket exists. Sign in again if the session expired. |
| OCR needed | Upload a searchable PDF. BidBrief preserves PDF page numbers and flags pages with little text. |
| Gemini is unavailable or rate-limited | Check the key, model access, and AI Studio quota. Choose **Resume analysis** when quota is available. Completed batches are retained. |
| Keyword retrieval is active | The embedding endpoint was unavailable. Tender-scoped PostgreSQL full-text search is active for that PDF. |
| Comparison is stale | Company details or evidence changed. Run the readiness check again before exporting. |

Use only public tender documents and fictional company records while testing. Review every report against the original tender and amendments before acting on it.

## Architecture

- Next.js App Router, TypeScript, Tailwind CSS, and accessible custom components.
- Supabase Auth with server-rendered sessions, private Storage, PostgreSQL, and Row Level Security. Authenticated browser uploads go straight to Storage. The backend uses the signed-in session and a publishable key. Apply the [database migration](../supabase/migrations/202612050001_bidbrief.sql) when setting up a new Supabase project.
- PDF.js extracts numbered pages. Chunked extraction uses the Gemini Developer API and the official Google GenAI SDK. Gemini 3.1 Flash-Lite returns structured findings. The server verifies each quote against the claimed PDF page before storing it.
- Gemini Embedding 001 produces normalized 768-dimensional vectors. Retrieval ranks keyword and vector matches from the selected tender with reciprocal rank fusion. Signed-in workspaces fall back to PostgreSQL full-text retrieval. Guests retrieve passages from text and vectors held in the browser tab. Answers use at most eight retrieved chunks.
- For signed-in workspaces, checkpointed processing preserves completed work between requests. Each call claims a short database lease. Continue with **Resume analysis** after leaving the page, a timeout, or a quota error.
- Readiness checks are deterministic. Explicit thresholds for a comparable financial year or project scope can be assessed from verified evidence. Ambiguous clauses, exemptions, conflicts, and qualifications requiring judgment need review. A low project count becomes **DOES NOT MEET** only when the supported record is explicitly complete. Reports become stale when company evidence changes.

## Limits and data handling

The MVP accepts text PDFs of up to 10 MB and 120 pages with up to 480 searchable chunks per PDF. Workspaces support up to 50 tender PDFs and 50 company PDFs. Image-only scans need an OCR-processed replacement. Review pages flagged as having little extractable text. Signed-in limits are eight questions, 30 processing requests, 12 document registrations, and 10 comparisons per user per minute. The guest API limits analysis requests per server instance. The provider may impose stricter project-wide limits. PDF parsing and evidence extraction are designed for short, supervised batches. Leave the tender or document page open while analysis runs.

Use public tenders and fictional company PDFs for development. Gemini’s unpaid services may use submitted content to improve Google products, subject to regional terms. Team accounts, OCR, private production AI hosting, and legal certification are outside this MVP. Final eligibility is determined by the issuing organisation.

## Local development and verification

Use Node.js 24 and the lockfile. Signed-in features require Supabase. Guest mode can open without Supabase, and PDF analysis and Q&A require Gemini.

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
BIDBRIEF_E2E=1 NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321" \
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="your-local-publishable-key" \
  npm run test:browser -- workflow.spec.ts
```

The workflow saves the A4 readiness report as `readiness.pdf` in its Playwright output folder under `test-results/`. The full test uses real Supabase Auth, Mailpit, Storage, PostgREST, and pgvector. An HTTP fixture supplies clearly fictional Gemini responses to the official SDK. The fixture runs only for the automated workflow. `BIDBRIEF_MAILPIT` defaults to `http://127.0.0.1:54324`.

[Supabase Next.js guide](https://supabase.com/docs/guides/auth/server-side/nextjs) · [Gemini models](https://ai.google.dev/gemini-api/docs/models) · [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) · [Gemini embeddings](https://ai.google.dev/gemini-api/docs/embeddings)
