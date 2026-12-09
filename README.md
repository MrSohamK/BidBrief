# BidBrief

BidBrief helps Indian micro, small, and medium enterprises (MSMEs) assess whether they are ready to bid on government tenders. It is a working alpha for small bid teams, with tender consultants as a secondary audience.

## The Problem

Tender portals help teams find opportunities. Evaluating one still means reading long PDFs, interpreting eligibility clauses, and checking them against company records. Small bid teams can spend time preparing a bid before spotting a missing document or an unmet requirement.

## The Solution

BidBrief brings tender requirements and company evidence into one workspace. Teams can review the original wording, verify the facts they rely on, and see which requirements they meet and which need attention before deciding whether to bid.

## Key Features

- Extract requirements and deadlines from searchable tender PDFs, and review facts extracted from supporting company PDFs.
- Ask questions about a tender and get verified excerpts with PDF page citations.
- Compare tender criteria with verified company evidence, review gaps, and export a bid-readiness report as a PDF.

## Product Thinking & Development

The case study follows the product from secondary market research, provisional personas, and competitor analysis to positioning, a prioritised MVP, a PRD, UX, and implementation. The alpha delivers the PDF-to-report workflow, with tests for retrieval, citations, and readiness rules. Customer interviews, pilot rollout, pricing, and growth metrics are proposed work.

## Tech Stack

Next.js, TypeScript, Tailwind CSS, PDF.js, Google Gemini API, Supabase (Auth, Storage, and PostgreSQL with pgvector), and Vercel. Tender Q&A uses hybrid retrieval-augmented generation (RAG), combining keyword and vector search.

## Product Documentation

1. [Product Discovery & Strategy](docs/product/01-Product-Discovery-and-Strategy.pdf) · Market research, customer segments, positioning, and a validation plan.
2. [Product Planning & PRD](docs/product/02-Product-Planning-and-PRD.pdf) · MVP scope, prioritisation, user journeys, requirements, and roadmap.
3. [Product Design & Development](docs/product/03-Product-Design-and-Development.pdf) · UX flows, proposed mockups, architecture, and AI testing.
4. [Product Launch & Growth](docs/product/04-Product-Launch-and-Growth.pdf) · Proposed go-to-market plan, pricing hypotheses, and success measures.

## Live Application

Choose **Continue as guest** to try the workspace with your own PDFs. Guest work clears when you reload or leave the session. Sign up to keep your work across sessions.

[Open BidBrief](https://bidbrief-alpha.vercel.app/) · [Try as a guest](https://bidbrief-alpha.vercel.app/demo)

## Source Code

[GitHub repository](https://github.com/MrSohamK/BidBrief) · [Developer setup](docs/SETUP.md)
