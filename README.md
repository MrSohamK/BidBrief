# BidBrief

An AI-powered tender intelligence and bid-readiness platform designed to help Indian MSMEs understand tender requirements and evaluate their eligibility using company documents.

## Product Overview

Small bid teams and tender consultants have to read lengthy government tender PDFs and check eligibility against company records before deciding whether to bid. BidBrief brings tender clauses and verified company evidence into one workspace, so users can trace each finding to its source and see which requirements need attention.

## Product Documentation

- [01 – Product Discovery & Strategy](01_Product_Discovery_and_Strategy.pdf) · Market research, customer segments, competitor analysis, and positioning.
- [02 – Product Planning & PRD](02_Product_Planning_and_PRD.pdf) · MVP scope, prioritisation, requirements, user journeys, and roadmap.
- [03 – Product Design & Development](03_Product_Design_and_Development.pdf) · User flows, proposed mockups, implementation, and the AI test plan.
- [04 – Product Launch & Growth](04_Product_Launch_and_Growth.pdf) · Proposed pilot, acquisition channels, pricing hypotheses, and success measures.

## Product Development Journey

- Secondary research, customer segmentation, and competitor analysis shape the value proposition and product strategy.
- The PRD, feature priorities, and user journeys define the MVP. The working alpha delivers the PDF-to-report workflow, with tests for retrieval, citations, and readiness rules.
- The go-to-market and growth plan proposes customer interviews, a pilot, pricing tests, and success measures.

## Key Features

- Analyse searchable tender PDFs and verify facts extracted from company documents.
- Ask tender questions and get verified excerpts with PDF page citations.
- Compare requirements against verified company evidence, review gaps, and export a bid-readiness report as a PDF.

## Technology Stack

Next.js, TypeScript, Tailwind CSS, PDF.js, Google Gemini API, Supabase Auth and Storage, PostgreSQL with pgvector, and Vercel. Tender Q&A uses hybrid retrieval-augmented generation (RAG) with keyword and semantic search.

## AI Evaluation

The [December 13 Gemini run](evals/reports/release-confirmed/summary.md) passed **60 of 60 synthetic cases** and all 297 checks. The [earlier benchmark](evals/reports/release-confirmed-diff/comparison.md) had 54 passes, one partial pass and five failures. After a fix for duplicate project exclusions, [all seven related cases](evals/reports/exclusion-followup/summary.md) passed again. Model outputs can vary. Check the cited clauses and exclusions before deciding whether to bid.

[Evaluation guide and earlier runs](evals/README.md) · [Browser checks](evals/reports/dec13-release/browser.md) · [Sample readiness report](evals/reports/dec13-release/readiness.pdf)

## Live Application

Sign-up is required to save a workspace across sessions. **Continue as guest** opens a temporary workspace without an account.

[Open BidBrief](https://bidbrief-alpha.vercel.app/) · [Try as a guest](https://bidbrief-alpha.vercel.app/demo)

## Source Code

The [application source](src/), [tests](tests/), and [database migrations](supabase/migrations/) are available in this repository. [Setup guide](docs/SETUP.md) · [AI evaluation](evals/README.md)
