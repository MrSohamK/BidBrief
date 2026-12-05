import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { BUCKET, categories, MAX_PDF_BYTES, type Document } from "@/lib/domain";
import { apiError, apiInput, dbResult, RequestError } from "@/lib/http";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("register"), id: z.uuid(), kind: z.enum(["company", "tender"]), category: z.enum([...categories, "Tender"]),
    filename: z.string().trim().min(5).max(200).regex(/\.pdf$/i), size: z.number().int().min(1).max(MAX_PDF_BYTES), replace: z.uuid().nullable() }),
  z.object({ action: z.literal("delete"), id: z.uuid() }),
  z.object({ action: z.literal("open"), id: z.uuid() }),
]);

export async function POST(request: NextRequest) {
  try {
    const { client, userId, input } = await apiInput(request, schema);
    if (input.action === "register") {
      const company = dbResult(await client.from("companies").select("id").eq("owner_id", userId).maybeSingle(), "Could not load the company profile.");
      if (!company) throw new RequestError("Create a company profile before uploading.", 409);
      const existing = dbResult(await client.from("documents").select("id, kind").eq("id", input.id).eq("owner_id", userId).maybeSingle(), "Could not check the uploaded document.");
      if (existing) {
        const tender = existing.kind === "tender" ? dbResult(await client.from("tenders").select("id").eq("document_id", input.id).maybeSingle(), "Could not check the uploaded tender.") : null;
        return NextResponse.json({ id: existing.id, tender: tender?.id ?? null });
      }
      const replacement = input.replace ? dbResult(await client.from("documents").select("storage_path")
        .eq("id", input.replace).eq("owner_id", userId).eq("company_id", company.id).eq("kind", "company").maybeSingle(), "Could not load the document to replace.") : null;
      if (input.replace && !replacement) throw new RequestError("This document could not be found.", 404);
      const tender = dbResult(await client.rpc("bidbrief_register", {
        p_id: input.id, p_company: company.id, p_kind: input.kind, p_category: input.category, p_filename: input.filename, p_size: input.size, p_replace: input.replace,
      }), "The upload could not be registered. Try again.");
      const cleanup = replacement ? await client.storage.from(BUCKET).remove([replacement.storage_path]) : null;
      return NextResponse.json({ id: input.id, tender, cleanupPending: Boolean(cleanup?.error) });
    }
    const doc = dbResult(await client.from("documents").select("*").eq("id", input.id).eq("owner_id", userId).maybeSingle(), "Could not load this document.") as Document | null;
    if (!doc) throw new RequestError("This document could not be found.", 404);
    if (input.action === "open") {
      const link = dbResult(await client.storage.from(BUCKET).createSignedUrl(doc.storage_path, 90), "The PDF could not be opened. Try again.");
      return NextResponse.json({ url: link?.signedUrl });
    }
    dbResult(await client.storage.from(BUCKET).remove([doc.storage_path]), "The PDF could not be removed from storage. Try again.");
    dbResult(await client.rpc("bidbrief_delete", { p_id: doc.id }), "The PDF was removed from storage. Retry to clear its workspace records.");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
