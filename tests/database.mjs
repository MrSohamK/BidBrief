import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";

const migration = await readFile(new URL("../supabase/migrations/202612050001_bidbrief.sql", import.meta.url), "utf8");
const db = await PGlite.create({ extensions: { vector } });
const id = number => `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;
const [alice, bob, tenderDoc, companyDoc] = [1, 2, 3, 4].map(id);
const query = async (text, values = []) => (await db.query(text, values)).rows;
const first = async (text, values = []) => (await query(text, values))[0];
const json = value => JSON.stringify(value);
const as = async user => {
  await db.exec("reset role; set role authenticated;");
  await query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
};
const checkpoint = (document, lease, stage, data) => query("select bidbrief_checkpoint($1,$2,$3,$4::jsonb)", [document, lease, stage, json(data)]);

try {
  // Minimal local Supabase schemas for running the production migration against PostgreSQL.
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text,metadata jsonb,primary key(bucket_id,name));
    create function storage.foldername(name text) returns text[] language sql as
      'select regexp_split_to_array(regexp_replace(name, ''/[^/]+$'', ''''), ''/'')';
    create function storage.filename(name text) returns text language sql as 'select regexp_replace(name, ''^.*/'', '''')';
    grant usage on schema auth,storage to authenticated;
    grant select,insert,delete on storage.objects to authenticated;
    alter table storage.objects enable row level security;
  `);
  await db.exec(migration);
  await db.exec("grant usage on schema extensions to authenticated");
  await query("insert into auth.users values ($1),($2)", [alice, bob]);
  await as(alice);
  assert.deepEqual(await query("select id from profiles"), [{ id: alice }]);
  const company = await first("insert into companies(name) values('Fictional Company A') returning id");
  const register = (doc, kind, category, replace = null) => first(
    "select bidbrief_register($1,$2,$3,$4,'Fictional.pdf',400,$5) as tender", [doc, company.id, kind, category, replace],
  );
  const upload = document => query("insert into storage.objects values ('bidbrief-pdfs',$1,$2::jsonb)", [
    `${alice}/${document}.pdf`, json({ mimetype: "application/pdf", size: 400 }),
  ]);
  await assert.rejects(register(tenderDoc, "tender", "Tender"), /MISSING_UPLOAD/);
  await upload(tenderDoc);
  const { tender } = await register(tenderDoc, "tender", "Tender");
  const chunk = { ordinal: 0, page: 2, body: "Minimum annual turnover for FY 2024-25 is INR 50 lakh." };
  const evidence = { page: 2, quote: chunk.body };
  const lease = await first("select * from bidbrief_claim($1)", [tenderDoc]);
  assert.equal(lease.stage, "parse");
  assert.deepEqual(await query("select * from bidbrief_claim($1)", [tenderDoc]), []);
  await checkpoint(tenderDoc, lease.lease_id, "parse", { pages: 2, unreadable: [], chunks: [chunk] });
  const extraction = await first("select * from bidbrief_claim($1)", [tenderDoc]);
  await checkpoint(tenderDoc, extraction.lease_id, "fail", { message: "Fictional provider failure" });
  const resume = await first("select * from bidbrief_claim($1)", [tenderDoc]);
  assert.equal(resume.stage, "extract");
  assert.equal(resume.cursor, 0);
  await checkpoint(tenderDoc, resume.lease_id, "extract", { cursor: 1, items: [] });
  const index = await first("select * from bidbrief_claim($1)", [tenderDoc]);
  const embedding = [1, ...Array(767).fill(0)];
  await checkpoint(tenderDoc, index.lease_id, "index", { cursor: 1, vectors: [{ ordinal: 0, embedding }] });
  const finish = await first("select * from bidbrief_claim($1)", [tenderDoc]);
  await checkpoint(tenderDoc, finish.lease_id, "finalize", {
    title: "Fictional tender", retrieval: "hybrid", metadata: {},
    requirements: [{ category: "turnover", title: "Turnover", description: chunk.body, rule: { kind: "review" }, evidence }],
  });
  const search = (question, vectorInput = null, workspace = company.id) => query(
    "select * from bidbrief_search($1,$2,$3,$4,$5::extensions.vector)", [tenderDoc, workspace, tender, question, vectorInput],
  );
  assert.equal((await search("What turnover is required?"))[0].page, 2);
  assert.equal((await search("unrelated terms", json(embedding)))[0].body, chunk.body);
  assert.deepEqual(await search("turnover", null, id(99)), []);
  const requirement = await first("select id from tender_requirements");
  await upload(companyDoc);
  await register(companyDoc, "company", "Financial statement");
  const companyParse = await first("select * from bidbrief_claim($1)", [companyDoc]);
  await checkpoint(companyDoc, companyParse.lease_id, "parse", { pages: 2, unreadable: [], chunks: [chunk] });
  const companyExtract = await first("select * from bidbrief_claim($1)", [companyDoc]);
  await checkpoint(companyDoc, companyExtract.lease_id, "extract", { cursor: 1, items: [] });
  const companyFinish = await first("select * from bidbrief_claim($1)", [companyDoc]);
  await checkpoint(companyDoc, companyFinish.lease_id, "finalize", { retrieval: "full_text",
    facts: [{ category: "turnover", label: "Company turnover", value: "INR 65 lakh", evidence, facts: {} }],
  });
  const fact = await first("select id, verification from company_facts");
  assert.equal(fact.verification, "pending");
  const revision = (await first("select evidence_revision from companies")).evidence_revision;
  await query("select bidbrief_verify($1,'verified')", [fact.id]);
  const match = { requirement_id: requirement.id, result: "NEEDS VERIFICATION", explanation: "Fictional", next_action: "Review", company_evidence: [] };
  const save = value => query("select bidbrief_save_matches($1,$2,$3::jsonb)", [tender, value, json([match])]);
  await assert.rejects(save(revision), /EVIDENCE_CHANGED/);
  await save((await first("select evidence_revision from companies")).evidence_revision);
  assert.equal((await first("select result from requirement_matches")).result, "NEEDS VERIFICATION");
  const message = await first("select * from bidbrief_save_chat($1,$2,$3,$4::jsonb,'hybrid')", [tender, "Turnover?", chunk.body, json([evidence])]);
  assert.ok(message.message_id);
  await as(bob);
  await query("insert into companies(name) values ('Fictional Company B')");
  for (const table of ["documents", "tenders", "document_chunks", "company_facts", "tender_requirements", "requirement_matches", "chat_sessions", "chat_messages", "processing_jobs", "storage.objects"]) {
    assert.deepEqual(await query("select * from " + table), [], table);
  }
  assert.deepEqual(await search("turnover", json(embedding)), []);
  assert.deepEqual(await query("select * from bidbrief_claim($1)", [tenderDoc]), []);
  await assert.rejects(query("select bidbrief_save_chat($1,'Question','Answer','[]','hybrid')", [tender]), /NOT_FOUND/);
  await assert.rejects(query("insert into storage.objects values('bidbrief-pdfs',$1,'{}')", [`${alice}/${id(100)}.pdf`]), /row-level security/);
  await query("select bidbrief_verify($1,'rejected'),bidbrief_delete($2)", [fact.id, tenderDoc]);
  for (let i = 0; i < 8; i++) assert.equal((await first("select bidbrief_rate('chat') as allowed")).allowed, true);
  assert.equal((await first("select bidbrief_rate('chat') as allowed")).allowed, false);
  await as(alice);
  assert.equal((await first("select verification from company_facts")).verification, "verified");
  assert.ok(await first("select id from tenders"));
  await query("select bidbrief_delete($1)", [tenderDoc]);
  assert.deepEqual(await query("select * from chat_messages"), []);
  assert.deepEqual(await query("select * from requirement_matches"), []);
  console.log("Migration, private storage policies, processing leases, retry, vector and full-text search, verification, report freshness, rate limits, and cross-user isolation passed.");
} finally {
  await db.close();
}
