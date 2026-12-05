import { createServer } from "node:http";
import { emptyQualifiers } from "../src/lib/domain";
import { companyClause, tenderClause } from "./fictional-pdf";

// An HTTP fixture for the official SDK. Only started by automated tests.
export function geminiFixture() {
  let failure: "rate" | "embedding" | "invalid_citation" | "schema" | "schema_fallback" | "free_tier" | null = null;
  const server = createServer(async (request, response) => {
    response.setHeader("Content-Type", "application/json");
    const raw = [];
    for await (const part of request) raw.push(part);
    if (request.method !== "POST") {
      response.writeHead(405).end();
      return;
    }
    const body = JSON.parse(Buffer.concat(raw).toString());
    if (request.url?.startsWith("/fixture/")) {
      failure = body.failure;
      response.end(JSON.stringify({ ok: true }));
      return;
    }
    if (failure === "rate") {
      failure = null;
      response.writeHead(429).end(JSON.stringify({ error: { code: 429, status: "RESOURCE_EXHAUSTED", message: "Fictional quota limit." } }));
      return;
    }
    if (request.url?.endsWith(":batchEmbedContents")) {
      if (failure === "embedding") {
        failure = null;
        response.writeHead(503).end(JSON.stringify({ error: { code: 503, status: "UNAVAILABLE", message: "Fictional embedding failure." } }));
        return;
      }
      if (body.requests.some((item: { outputDimensionality?: number }) => item.outputDimensionality !== 768)) {
        response.writeHead(400).end(JSON.stringify({ error: { code: 400, status: "INVALID_ARGUMENT", message: "Expected a 768-dimensional fixture vector." } }));
        return;
      }
      const embeddings = body.requests.map(() => ({ values: [1, ...Array(767).fill(0)] }));
      response.end(JSON.stringify({ embeddings }));
      return;
    }
    const schema = body.generationConfig?.responseJsonSchema;
    if (body.generationConfig?.temperature !== undefined ||
        (schema && /"(?:maxItems|minItems|minimum|maximum|anyOf)"\s*:/.test(JSON.stringify(schema)))) {
      response.writeHead(400).end(JSON.stringify({ error: {
        code: 400, status: "INVALID_ARGUMENT", message: "Unexpected request fields in BidBrief’s test fixture.",
      } }));
      return;
    }
    if (failure === "schema") {
      if (!schema) {
        response.writeHead(500).end(JSON.stringify({ error: { message: "Expected structured output on the first request." } }));
        return;
      }
      failure = "schema_fallback";
      response.writeHead(400).end(JSON.stringify({ error: {
        code: 400, status: "INVALID_ARGUMENT", message: "The response schema is too complex.",
      } }));
      return;
    }
    if (failure === "schema_fallback") {
      failure = null;
      if (schema || body.generationConfig?.responseMimeType !== "application/json") {
        response.writeHead(500).end(JSON.stringify({ error: { message: "Expected JSON mode on the second request." } }));
        return;
      }
    }
    if (failure === "free_tier") {
      failure = null;
      response.writeHead(400).end(JSON.stringify({ error: {
        code: 400, status: "FAILED_PRECONDITION", message: "Gemini API free tier is not available in your country.",
      } }));
      return;
    }
    const input = JSON.parse(body.contents[0].parts[0].text) as {
      source: { page: number; text: string }[];
      kind?: string;
      question?: string;
    };
    const locate = (text: string) => input.source.find(section => section.text.includes(text))?.page;
    const tenderPage = locate(tenderClause);
    const companyPage = locate(companyClause);
    let data: object = { items: [] };
    if (input.kind === "company" && companyPage) {
      data = { items: [{ type: "fact", category: "turnover", label: "Annual turnover", value: "INR 65 lakh",
        rule: "review", qualifiers: { ...emptyQualifiers, fiscalYear: "2024-25", amount: 6_500_000 }, evidence: { page: companyPage, quote: companyClause } }] };
    }
    if (input.kind === "tender" && tenderPage) {
      const title = "Fictional district procurement tender";
      const deadline = "20/12/2027 at 3:00 PM IST";
      const dueQuote = `Bid submission closes on ${deadline}.`;
      const metadata = [
        { category: "title", label: "Tender title", value: title, quote: `Tender title: ${title}.` },
        { category: "deadline", label: "Submission deadline", value: deadline, quote: dueQuote },
      ].flatMap(({ quote, ...item }) => locate(quote) ? [{ ...item, type: "metadata", rule: "review", qualifiers: emptyQualifiers, evidence: { page: locate(quote), quote } }] : []);
      data = { items: [...metadata, { type: "requirement", category: "turnover", label: "Minimum annual turnover", value: tenderClause,
        rule: "annual_turnover_min", qualifiers: { ...emptyQualifiers, fiscalYear: "2024-25", amount: 5_000_000 }, evidence: { page: tenderPage, quote: tenderClause } }] };
    }
    if (input.question) {
      const found = Boolean(tenderPage && /turnover/i.test(input.question));
      data = { supported: found, excerpts: found ? [{ page: failure === "invalid_citation" ? 99 : tenderPage, quote: tenderClause }] : [] };
      if (failure === "invalid_citation") failure = null;
    }
    response.end(JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(data) }] }, finishReason: "STOP" }] }));
  });
  return server;
}
