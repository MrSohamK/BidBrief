import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";

export async function createBidBriefDatabase() {
  const migration = await readFile(new URL("../../supabase/migrations/202612050001_bidbrief.sql", import.meta.url), "utf8");
  const db = await PGlite.create({ extensions: { vector } });
  try {
    // Minimal local Supabase schemas for running the production migration against PostgreSQL.
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create schema storage;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(bucket_id text,name text,metadata jsonb,primary key(bucket_id,name));
      create function storage.foldername(name text) returns text[] language sql as
        'select regexp_split_to_array(regexp_replace(name, ''/[^/]+$'', ''''), ''/'')';
      create function storage.filename(name text) returns text language sql as 'select regexp_replace(name, ''^.*/'', '''')';
      grant usage on schema auth,storage to authenticated;
      grant select,insert,delete on storage.objects to authenticated;
      alter table storage.objects enable row level security;
    `);
    await db.exec(migration);
    await db.exec("grant usage on schema extensions to authenticated");
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
