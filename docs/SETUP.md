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
4. BidBrief requests `gemini-3.1-flash-lite` and `gemini-embedding-001`. Verify your project offers both models on the free tier. If the embedding endpoint is unavailable, analysis and Q&A use PostgreSQL keyword retrieval.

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
