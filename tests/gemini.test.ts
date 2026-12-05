import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { abstention, answerWithEvidence, embed, extractFindings } from "../src/lib/ai";
import { geminiFixture } from "./gemini-fixture";
import { companyClause, tenderClause } from "./fictional-pdf";

test("the official Gemini SDK validates extraction, embeddings, citations, and provider errors", async () => {
  const server = geminiFixture();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const previous = { key: process.env.GEMINI_API_KEY, origin: process.env.GOOGLE_GEMINI_BASE_URL };
  process.env.GEMINI_API_KEY = "fictional-fixture-key";
  process.env.GOOGLE_GEMINI_BASE_URL = url;
  const fail = async (failure: string) => {
    const response = await fetch(url + "/fixture/fail", { method: "POST", body: JSON.stringify({ failure }) });
    assert.ok(response.ok);
  };

  try {
    const document = [{ ordinal: 0, page: 2, body: tenderClause }];
    const company = [{ ordinal: 0, page: 1, body: companyClause }];
    assert.equal((await extractFindings(document, "tender"))[0].evidence.page, 2);
    assert.equal((await extractFindings(company, "company"))[0].qualifiers.amount, 6_500_000);
    await fail("schema");
    assert.equal((await extractFindings(company, "company"))[0].evidence.quote, companyClause);
    await fail("free_tier");
    await assert.rejects(extractFindings(document, "tender"), /current tier or region/);
    assert.equal((await embed([tenderClause, companyClause], "document")).length, 2);
    assert.equal((await embed(["turnover"], "query"))[0].length, 768);
    assert.equal((await answerWithEvidence("What is the turnover?", document)).answer, tenderClause);
    assert.equal((await answerWithEvidence("Is insurance required?", document)).answer, abstention);
    await fail("invalid_citation");
    assert.deepEqual(await answerWithEvidence("What is the turnover?", document), { answer: abstention, citations: [] });
    await fail("rate");
    await assert.rejects(extractFindings(document, "tender"), /rate limit/);
    await fail("embedding");
    await assert.rejects(embed([tenderClause], "document"), /temporarily unavailable/);
  } finally {
    if (previous.key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous.key;
    if (previous.origin === undefined) delete process.env.GOOGLE_GEMINI_BASE_URL;
    else process.env.GOOGLE_GEMINI_BASE_URL = previous.origin;
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
