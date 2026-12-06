# BidBrief

BidBrief helps Indian micro, small, and medium enterprises (MSMEs) review government tenders and assess whether they are ready to bid. It pulls requirements and deadlines from tender PDFs, answers questions with page citations, and compares eligibility criteria with verified company documents.

[Try as a guest](https://bidbrief-alpha.vercel.app/demo) · [Open the live app](https://bidbrief-alpha.vercel.app/) · [Developer setup](docs/SETUP.md)

## Guest mode

Choose **Continue as guest** to use the full workspace without an account. Upload your own PDFs, verify facts, ask questions, and generate a report. Your PDFs and workspace data stay in the current tab and clear when you reload, close the tab, or end the session. Sign in to keep your work across sessions.

## How to use it

1. Create a company profile in **Company profile**.
2. In **Documents**, upload a supporting PDF, choose **Start analysis**, and verify the extracted facts you want to use.
3. Choose **Upload tender**, add the tender PDF, and start analysis.
4. Use **Ask tender** to ask about requirements, deadlines, or fees. BidBrief shows the original excerpt and its PDF page when it finds supporting evidence.
5. Open **Bid readiness** and run the comparison. Review what you meet, what falls short, and what needs evidence or verification. Open **View report** and use **Print / save PDF** to export it.

Use searchable PDFs up to 10 MB and 120 pages. For a demo, use a public tender and fictional company documents. Gemini processes extracted text and questions during analysis.

## Tech stack

| Area | Tools |
| --- | --- |
| Web app | Next.js, TypeScript, Tailwind CSS |
| PDF analysis and Q&A | PDF.js, Google Gemini |
| Accounts and saved workspaces | Supabase Auth, Storage, PostgreSQL with pgvector |
| Hosting and browser tests | Vercel, Playwright |

BidBrief checks quoted passages against their source pages. Readiness results use explicit comparison rules and flag requirements that need human review.
