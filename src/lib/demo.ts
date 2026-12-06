import "server-only";
import { emptyQualifiers, type Fact, type Requirement } from "./domain";
import { compareRequirements } from "./matching";

export const demoCompany = "Asterfield Digital Services";
export const demoTender = {
  title: "Digitisation of municipal records",
  issuer: "Navapur Municipal Council",
  reference: "DEMO-NMC-027",
  deadline: "18 February 2027, 3:00 pm IST",
  deadlineEvidence: { page: 2, quote: "Bids must be submitted by 3:00 pm IST on 18 February 2027." },
};

export const demoRequirements: Requirement[] = [
  {
    id: "turnover", category: "turnover", title: "Minimum annual turnover",
    description: "Meet the annual turnover threshold for the specified financial year.",
    evidence: { page: 5, quote: "The bidder must have a minimum annual turnover of INR 50 lakh in FY 2025-26." },
    rule: { ...emptyQualifiers, kind: "annual_turnover_min", amount: 5_000_000, fiscalYear: "2025-26" },
  },
  {
    id: "experience", category: "experience", title: "Completed digitisation projects",
    description: "Demonstrate three completed public records digitisation projects within the eligible financial years.",
    evidence: { page: 6, quote: "The bidder must show at least three completed public records digitisation projects during FY 2023-24 to FY 2025-26." },
    rule: { ...emptyQualifiers, kind: "completed_projects_min", count: 3, scope: "public records digitisation", period: "FY 2023-24 to FY 2025-26" },
  },
  {
    id: "certification", category: "certification", title: "Information security certification",
    description: "Confirm that the ISO 27001 certificate will remain valid on the submission date.",
    evidence: { page: 7, quote: "An ISO 27001 certificate valid on the bid submission date must be enclosed." },
    rule: { ...emptyQualifiers, kind: "review" },
  },
  {
    id: "authorisation", category: "mandatory_document", title: "Authorisation letter",
    description: "Include a signed letter authorising the person submitting the bid.",
    evidence: { page: 9, quote: "Upload a signed authorisation letter naming the person authorised to submit the bid." },
    rule: { ...emptyQualifiers, kind: "review" },
  },
];

export const demoDocuments: Record<string, string> = {
  financial: "FY 2025–26 financial statement",
  projects: "Completed projects register",
  certification: "ISO 27001 certificate excerpt",
};

export const demoFacts: Fact[] = [
  {
    id: "turnover", document_id: "financial", category: "turnover", label: "Annual turnover",
    value: "₹62 lakh in FY 2025–26", verification: "verified", created_at: "2026-12-05T06:00:00Z",
    evidence: { page: 3, quote: "The annual turnover for FY 2025-26 was INR 62 lakh." },
    facts: { ...emptyQualifiers, amount: 6_200_000, fiscalYear: "2025-26" },
  },
  {
    id: "experience", document_id: "projects", category: "experience", label: "Completed projects",
    value: "Two completed projects in the eligible period", verification: "verified", created_at: "2026-12-05T06:00:00Z",
    evidence: { page: 4, quote: "The complete list contains two completed public records digitisation projects during FY 2023-24 to FY 2025-26." },
    facts: { ...emptyQualifiers, count: 2, scope: "public records digitisation", period: "FY 2023-24 to FY 2025-26", complete: true },
  },
  {
    id: "certification", document_id: "certification", category: "certification", label: "ISO 27001 certificate",
    value: "Certificate excerpt with no visible expiry date", verification: "pending", created_at: "2026-12-05T06:00:00Z",
    evidence: { page: 1, quote: "Asterfield Digital Services operates an ISO 27001 certified information security management system." },
    facts: emptyQualifiers,
  },
];

export const demoQuestions = [
  { question: "What is the submission deadline?", evidence: demoTender.deadlineEvidence },
  { question: "How much annual turnover is required?", evidence: demoRequirements[0].evidence },
  { question: "How many completed projects do I need?", evidence: demoRequirements[1].evidence },
  { question: "Do I need an authorisation letter?", evidence: demoRequirements[3].evidence },
];

export const demoMatches = compareRequirements(demoRequirements, demoFacts, demoDocuments);
