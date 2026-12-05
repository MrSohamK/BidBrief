"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { profileFields } from "@/lib/domain";
import { workspace } from "@/lib/workspace";

type SaveState = { error?: string; saved?: boolean };

export async function saveCompany(_previous: SaveState, form: FormData): Promise<SaveState> {
  const { client, userId, company } = await workspace();
  if (!client || !userId) return { error: "Connect Supabase before saving the company profile." };
  const name = z.string().trim().min(1).max(160).safeParse(form.get("name"));
  if (!name.success) return { error: "Enter a company name of up to 160 characters." };
  const details = Object.fromEntries(profileFields.map(([key]) => [key, String(form.get(key) ?? "").trim()]));
  if (Object.values(details).some(value => value.length > 2500)) return { error: "Company fields can contain up to 2,500 characters each." };
  const data = { name: name.data, details };
  let result = company ? await client.from("companies").update(data).eq("owner_id", userId)
    : await client.from("companies").insert({ ...data, owner_id: userId });
  if (!company && result.error?.code === "23505") result = await client.from("companies").update(data).eq("owner_id", userId);
  if (result.error) return { error: "The company profile could not be saved. Try again." };
  revalidatePath("/", "layout");
  return { saved: true };
}
