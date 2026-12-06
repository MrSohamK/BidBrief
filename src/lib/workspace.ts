import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { guestCookie, supabaseReady } from "./config";
import { serverClient } from "./supabase";
import type { Company, Document, Tender } from "./domain";

export const workspace = cache(async () => {
  const guest = (await cookies()).get(guestCookie)?.value === "1";
  const empty = { client: null, company: null, userId: null, email: "", loadError: false, guest };
  if (!supabaseReady) return empty;
  const client = await serverClient();
  const { data, error } = await client.auth.getClaims();
  if (error || !data?.claims.sub) {
    if (guest) return empty;
    redirect("/login");
  }
  const { data: company, error: companyError } = await client.from("companies").select("*").eq("owner_id", data.claims.sub).maybeSingle();
  return {
    client, company: company as Company | null, userId: data.claims.sub, guest: false,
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

export const workspaceTime = cache(() => Date.now());
