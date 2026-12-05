import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseReady } from "./config";
import { serverClient } from "./supabase";
import type { Company, Document, Tender } from "./domain";

export const workspace = cache(async () => {
  if (!supabaseReady) return { client: null, company: null, userId: null, email: "", loadError: false };
  const client = await serverClient();
  const { data, error } = await client.auth.getClaims();
  if (error || !data?.claims.sub) redirect("/login");
  const { data: company, error: companyError } = await client.from("companies").select("*").eq("owner_id", data.claims.sub).maybeSingle();
  return {
    client, company: company as Company | null, userId: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : "", loadError: Boolean(companyError),
  };
});

export async function workspaceLists() {
  const { client, company } = await workspace();
  if (!client || !company) return { documents: [] as Document[], tenders: [] as Tender[], error: false };
  const [docs, tenders] = await Promise.all([
    client.from("documents").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
    client.from("tenders").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
  ]);
  return {
    documents: (docs.data ?? []) as Document[], tenders: (tenders.data ?? []) as Tender[],
    error: Boolean(docs.error || tenders.error),
  };
}

export function upcomingTenders(tenders: Tender[], now = Date.now()) {
  return tenders.filter(tender => tender.deadline && Date.parse(tender.deadline) > now)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!)).slice(0, 4);
}
