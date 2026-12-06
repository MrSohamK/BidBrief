"use server";

import { revalidatePath } from "next/cache";
import { readCompanyProfile } from "@/lib/company-profile";
import { workspace } from "@/lib/workspace";

type SaveState = { error?: string; saved?: boolean };

export async function saveCompany(_previous: SaveState, form: FormData): Promise<SaveState> {
  const { client, userId, company } = await workspace();
  if (!client || !userId) return { error: "Connect Supabase before saving the company profile." };
  const { data, error } = readCompanyProfile(form);
  if (!data) return { error };
  let result = company ? await client.from("companies").update(data).eq("owner_id", userId)
    : await client.from("companies").insert({ ...data, owner_id: userId });
  if (!company && result.error?.code === "23505") result = await client.from("companies").update(data).eq("owner_id", userId);
  if (result.error) return { error: "The company profile could not be saved. Try again." };
  revalidatePath("/", "layout");
  return { saved: true };
}
