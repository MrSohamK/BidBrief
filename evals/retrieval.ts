import { randomUUID } from "node:crypto";
import { type Chunk, type Finding, type Job } from "../src/lib/domain";
import { finalData } from "../src/lib/analysis";
import { keywordQuery } from "../src/lib/tender-search";
import { createBidBriefDatabase } from "../tests/support/database.mjs";

type IndexedInput = {
  id: string;
  size: number;
  parsed: { pages: number; unreadable: number[]; chunks: Chunk[] };
  findings: Finding[];
  vectors: number[][] | null;
};
type Scope = { owner: string; company: string; document: string; tender: string };
export type Passage = { document: string; page: number; body: string };

export async function createRetrieval() {
  const db = await createBidBriefDatabase();
  const indexed = new Map<string, Scope>();

  async function as(owner: string) {
    await db.exec("reset role; set role authenticated");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [owner]);
  }

  async function register(input: IndexedInput) {
    if (indexed.has(input.id)) return;
    const owner = randomUUID();
    const document = randomUUID();
    await db.exec("reset role");
    await db.query("insert into auth.users(id) values ($1)", [owner]);
    await as(owner);
    const { rows: [company] } = await db.query<{ id: string }>(
      "insert into companies(name) values ('Synthetic evaluation workspace') returning id",
    );
    await db.query("insert into storage.objects values ('bidbrief-pdfs', $1, $2::jsonb)", [
      `${owner}/${document}.pdf`, JSON.stringify({ mimetype: "application/pdf", size: input.size }),
    ]);
    const { rows: [registered] } = await db.query<{ id: string }>(
      "select bidbrief_register($1,$2,'tender','Tender',$3,$4,null) as id",
      [document, company.id, `${input.id}.pdf`, input.size],
    );
    async function checkpoint(operation: string, value: object) {
      const { rows: [lease] } = await db.query<Pick<Job, "lease_id">>("select lease_id from bidbrief_claim($1)", [document]);
      if (!lease?.lease_id) throw new Error("The local evaluation job could not be claimed.");
      await db.query("select bidbrief_checkpoint($1,$2,$3,$4::jsonb)", [document, lease.lease_id, operation, JSON.stringify(value)]);
    }

    const { chunks } = input.parsed;
    await checkpoint("parse", input.parsed);
    await checkpoint("extract", { items: input.findings, cursor: chunks.length });
    if (input.vectors) await checkpoint("index", {
      cursor: chunks.length, vectors: input.vectors.map((embedding, i) => ({ ordinal: chunks[i].ordinal, embedding })),
    });
    await checkpoint("finalize", finalData(input.findings, input.vectors ? "hybrid" : "full_text", "tender"));
    indexed.set(input.id, { owner, company: company.id, document, tender: registered.id });
  }

  async function search(id: string, question: string, vector: number[] | null): Promise<Passage[]> {
    const scope = indexed.get(id);
    if (!scope) throw new Error("The selected tender was not indexed.");
    await as(scope.owner);
    const { rows } = await db.query<Pick<Chunk, "page" | "body">>(
      "select page,body from bidbrief_search($1,$2,$3,$4,$5::extensions.vector)",
      [scope.document, scope.company, scope.tender, keywordQuery(question, Boolean(vector)), vector ? JSON.stringify(vector) : null],
    );
    return rows.map(row => ({ document: id, ...row }));
  }

  async function searchOtherWorkspace(ownerDocument: string, target: string, question: string, vector: number[] | null) {
    const owner = indexed.get(ownerDocument);
    const foreign = indexed.get(target);
    if (!owner || !foreign) throw new Error("Both synthetic workspaces must be indexed.");
    await as(owner.owner);
    const { rows } = await db.query(
      "select id from bidbrief_search($1,$2,$3,$4,$5::extensions.vector)",
      [foreign.document, foreign.company, foreign.tender, keywordQuery(question, Boolean(vector)), vector ? JSON.stringify(vector) : null],
    );
    return rows.length;
  }

  return { register, search, searchOtherWorkspace, close: () => db.close() };
}
