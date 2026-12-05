import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const dynamic = "force-static";

export async function GET() {
  const sql = await readFile(join(process.cwd(), "supabase", "migrations", "202612050001_bidbrief.sql"), "utf8");
  return new Response(sql, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
