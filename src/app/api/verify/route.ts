import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiInput, dbResult, RequestError } from "@/lib/http";

export async function POST(request: NextRequest) {
  try {
    const { client, input, userId } = await apiInput(request, z.object({ id: z.uuid(), state: z.enum(["pending", "verified", "rejected"]) }));
    const fact = dbResult(await client.from("company_facts").select("id").eq("id", input.id).eq("owner_id", userId).maybeSingle(), "Could not load this company fact.");
    if (!fact) throw new RequestError("This company fact could not be found.", 404);
    dbResult(await client.rpc("bidbrief_verify", { p_id: input.id, p_state: input.state }), "Could not save the verification.");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
