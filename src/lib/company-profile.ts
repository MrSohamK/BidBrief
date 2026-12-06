import { z } from "zod";
import { profileFields } from "./domain";

export function readCompanyProfile(form: FormData) {
  const name = z.string().trim().min(1).max(160).safeParse(form.get("name"));
  if (!name.success) return { error: "Enter a company name of up to 160 characters." };
  const details = Object.fromEntries(profileFields.map(([key]) => [key, String(form.get(key) ?? "").trim()]));
  if (Object.values(details).some(value => value.length > 2500)) return { error: "Company fields can contain up to 2,500 characters each." };
  return { data: { name: name.data, details } };
}
