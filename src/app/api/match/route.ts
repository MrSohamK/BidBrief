import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { type Company, type Fact, type Requirement } from "@/lib/domain";
import { apiError, apiInput, applyRate, dbResult, RequestError } from "@/lib/http";
import { compareRequirements } from "@/lib/matching";

export async function POST(request: NextRequest) {
  try {
    const { client, userId, input } = await apiInput(request, z.object({ tender: z.uuid() }));
    const target = dbResult(await client.from("tenders").select("id, company_id, documents!inner(status, unreadable_pages)")
      .eq("id", input.tender).eq("owner_id", userId).maybeSingle(), "Could not load the tender.") as
      { id: string; company_id: string; documents: { status: string; unreadable_pages: number[] } } | null;
    if (!target) throw new RequestError("This tender could not be found.", 404);
    if (target.documents.status !== "ready") throw new RequestError("Finish processing the tender PDF before comparing eligibility.", 409);
    await applyRate(client, "match");
    const [companyResponse, docsResponse] = await Promise.all([
      client.from("companies").select("*").eq("id", target.company_id).eq("owner_id", userId).single(),
      client.from("documents").select("id, filename").eq("company_id", target.company_id).eq("owner_id", userId).eq("kind", "company"),
    ]);
    const company = dbResult(companyResponse, "Could not load the company profile.") as Company;
    const docs = dbResult(docsResponse, "Could not load company documents.") ?? [];
    const requirements: Requirement[] = [];
    const facts: Fact[] = [];
    async function list(table: "tender_requirements" | "company_facts") {
      const results = [];
      const size = 500;
      for (let offset = 0;; offset += size) {
        const base = client.from(table).select("*").eq("owner_id", userId).eq("company_id", target!.company_id);
        const response = table === "tender_requirements" ? base.eq("tender_id", input.tender) : base.neq("verification", "rejected");
        const batch = dbResult(await response.order("id").range(offset, offset + size - 1), "Could not load matching evidence.") ?? [];
        results.push(...batch);
        if (batch.length < size) return results;
      }
    }
    const [requirementRows, factRows] = await Promise.all([list("tender_requirements"), list("company_facts")]);
    requirements.push(...requirementRows as Requirement[]);
    facts.push(...factRows as Fact[]);
    const matches = compareRequirements(requirements, facts, Object.fromEntries(docs.map(doc => [doc.id, doc.filename])), company.details, target.documents.unreadable_pages.length > 0);
    dbResult(await client.rpc("bidbrief_save_matches", { p_tender: target.id, p_revision: company.evidence_revision, p_rows: matches }), "The comparison could not be saved.");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
