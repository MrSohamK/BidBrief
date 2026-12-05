begin;
create schema if not exists extensions;
create extension if not exists vector with schema extensions;
set local search_path = public, extensions;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 160),
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object'),
  evidence_revision bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  company_id uuid not null,
  kind text not null check (kind in ('company','tender')),
  category text not null check (category in ('GST certificate','Udyam registration','Incorporation','Financial statement','Work order','Experience certificate','ISO certificate','Other','Tender')),
  filename text not null check (char_length(filename) between 1 and 200),
  storage_path text generated always as (owner_id::text || '/' || id::text || '.pdf') stored unique,
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  status text not null default 'queued' check (status in ('queued','processing','ready','failed','ocr_required')),
  page_count integer check (page_count between 1 and 120),
  unreadable_pages integer[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (company_id, owner_id) references public.companies(id, owner_id) on delete cascade,
  check ((kind = 'tender') = (category = 'Tender')),
  unique (id, owner_id, company_id),
  unique (id, owner_id, company_id, kind)
);
create table public.tenders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  company_id uuid not null,
  document_id uuid not null unique,
  document_kind text generated always as ('tender'::text) stored,
  title text not null,
  reference_number text,
  issuer text,
  deadline timestamptz,
  metadata jsonb not null default '{}',
  match_revision bigint,
  checked_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (document_id, owner_id, company_id, document_kind) references public.documents(id, owner_id, company_id, kind) on delete cascade,
  unique (id, owner_id, company_id)
);
create table public.document_chunks (
  id bigint generated always as identity primary key,
  owner_id uuid not null,
  company_id uuid not null,
  document_id uuid not null,
  ordinal integer not null check (ordinal between 0 and 479),
  page integer not null check (page between 1 and 120),
  body text not null check (char_length(body) between 1 and 1800),
  embedding extensions.vector(768),
  search tsvector generated always as (to_tsvector('english',body)) stored,
  unique(document_id, ordinal),
  foreign key (document_id, owner_id, company_id) references public.documents(id, owner_id, company_id) on delete cascade
);
create table public.company_facts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  company_id uuid not null,
  document_id uuid not null,
  document_kind text generated always as ('company'::text) stored,
  category text not null,
  label text not null,
  value text not null,
  evidence jsonb not null,
  facts jsonb not null default '{}',
  verification text not null default 'pending' check (verification in ('pending','verified','rejected')),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (document_id, owner_id, company_id, document_kind) references public.documents(id, owner_id, company_id, kind) on delete cascade,
  unique (document_id, label, value, evidence)
);
create table public.tender_requirements (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  company_id uuid not null,
  tender_id uuid not null,
  category text not null,
  title text not null,
  description text not null,
  rule jsonb not null,
  evidence jsonb not null,
  foreign key (tender_id, owner_id, company_id) references public.tenders(id, owner_id, company_id) on delete cascade,
  unique (id, tender_id, owner_id, company_id),
  unique (tender_id, description, evidence)
);
create table public.requirement_matches (
  requirement_id uuid primary key,
  tender_id uuid not null,
  owner_id uuid not null,
  company_id uuid not null,
  result text not null check (result in ('MEETS','DOES NOT MEET','NEEDS VERIFICATION','NOT PROVIDED')),
  explanation text not null,
  next_action text not null,
  company_evidence jsonb not null default '[]',
  foreign key (requirement_id, tender_id, owner_id, company_id) references public.tender_requirements(id, tender_id, owner_id, company_id) on delete cascade
);
create table public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  company_id uuid not null,
  tender_id uuid not null,
  created_at timestamptz not null default now(),
  foreign key (tender_id, owner_id, company_id) references public.tenders(id, owner_id, company_id) on delete cascade,
  unique (tender_id, owner_id),
  unique (id, owner_id, company_id)
);
create table public.chat_messages (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  owner_id uuid not null default auth.uid(),
  company_id uuid not null,
  question text not null check (char_length(question) between 1 and 600),
  answer text not null,
  citations jsonb not null default '[]',
  retrieval text not null check (retrieval in ('hybrid','full_text')),
  created_at timestamptz not null default now(),
  foreign key (session_id, owner_id, company_id) references public.chat_sessions(id, owner_id, company_id) on delete cascade
);
create table public.processing_jobs (
  document_id uuid primary key,
  owner_id uuid not null,
  company_id uuid not null,
  stage text not null default 'parse' check (stage in ('parse','extract','index','done')),
  cursor integer not null default 0 check (cursor >= 0),
  total integer not null default 0 check (total between 0 and 480),
  findings jsonb not null default '[]',
  retrieval text not null default 'hybrid' check (retrieval in ('hybrid','full_text')),
  lease_id uuid,
  lease_until timestamptz,
  error text,
  updated_at timestamptz not null default now(),
  foreign key (document_id, owner_id, company_id) references public.documents(id, owner_id, company_id) on delete cascade
);
create table public.request_limits (
  owner_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  bucket timestamptz not null,
  count integer not null default 1,
  primary key (owner_id, action, bucket)
);

create index documents_owner_created on public.documents(owner_id, created_at desc);
create index tenders_owner_deadline on public.tenders(owner_id, deadline);
create index chunks_fts on public.document_chunks using gin(search);
create index company_facts_company on public.company_facts(company_id, verification);
create index requirements_tender on public.tender_requirements(tender_id);
create index matches_tender on public.requirement_matches(tender_id);
create index chat_messages_session on public.chat_messages(session_id, id);
do $$
declare relation text;
begin
  foreach relation in array array['companies','documents','tenders','document_chunks','company_facts','tender_requirements','requirement_matches','chat_sessions','chat_messages','processing_jobs','request_limits']
  loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from anon, authenticated', relation);
    if relation <> 'request_limits' then
      execute format('grant select on public.%I to authenticated', relation);
      execute format('create policy owner_read on public.%I for select to authenticated using ((select auth.uid()) = owner_id)', relation);
    end if;
  end loop;
end $$;
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
create policy owner_read on public.profiles for select to authenticated using ((select auth.uid()) = id);
grant insert (owner_id, name, details), update (name, details) on public.companies to authenticated;
create policy owner_create on public.companies for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy owner_edit on public.companies for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('bidbrief-pdfs','bidbrief-pdfs',false,10485760,array['application/pdf']);
create policy bidbrief_upload on storage.objects for insert to authenticated
with check (bucket_id = 'bidbrief-pdfs' and (storage.foldername(name))[1] = (select auth.uid())::text
  and cardinality(storage.foldername(name)) = 1
  and storage.filename(name) ~ '^[a-f0-9-]{36}\.pdf$');
create policy bidbrief_read on storage.objects for select to authenticated
using (bucket_id = 'bidbrief-pdfs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy bidbrief_delete on storage.objects for delete to authenticated
using (bucket_id = 'bidbrief-pdfs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create function public.bidbrief_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id) values(new.id) on conflict do nothing;
  return new;
end $$;
create trigger bidbrief_profile_created after insert on auth.users for each row execute function public.bidbrief_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;

create function public.bidbrief_company_updated() returns trigger language plpgsql set search_path='' as $$
begin
  new.updated_at := now();
  if old.name is distinct from new.name or old.details is distinct from new.details then
    new.evidence_revision := old.evidence_revision + 1;
  end if;
  return new;
end $$;
create trigger bidbrief_company_updated before update on public.companies for each row execute function public.bidbrief_company_updated();

create function public.bidbrief_fact_changed() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op = 'DELETE' then
    update public.companies set evidence_revision = evidence_revision + 1 where id = old.company_id;
  else
    update public.companies set evidence_revision = evidence_revision + 1 where id = new.company_id;
  end if;
  return null;
end $$;
create trigger bidbrief_fact_changed after insert or update of verification or delete on public.company_facts
for each row execute function public.bidbrief_fact_changed();

create function public.bidbrief_rate(p_action text) returns boolean
language plpgsql security definer set search_path='' as $$
declare limit_count integer; current_count integer; requester uuid := auth.uid();
begin
  if requester is null then return false; end if;
  limit_count := case p_action when 'chat' then 8 when 'process' then 30 when 'upload' then 12 when 'match' then 10 else 0 end;
  if limit_count = 0 then return false; end if;
  delete from public.request_limits where owner_id = requester and bucket < now() - interval '1 hour';
  insert into public.request_limits as limits(owner_id, action, bucket) values (requester, p_action, date_trunc('minute',now()))
  on conflict(owner_id,action,bucket) do update set count = least(limits.count + 1, 1000)
  returning count into current_count;
  return current_count <= limit_count;
end $$;

create function public.bidbrief_register(p_id uuid, p_company uuid, p_kind text, p_category text, p_filename text, p_size integer, p_replace uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare requester uuid := auth.uid(); created_tender uuid; replacement public.documents;
begin
  if not public.bidbrief_rate('upload') then raise exception 'RATE_LIMIT'; end if;
  perform 1 from public.companies where id=p_company and owner_id=requester for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if not exists (select from storage.objects where bucket_id='bidbrief-pdfs' and name=requester::text || '/' || p_id::text || '.pdf'
    and metadata->>'mimetype'='application/pdf' and (metadata->>'size')::bigint=p_size) then
    raise exception 'MISSING_UPLOAD';
  end if;
  if p_replace is not null then
    select * into replacement from public.documents where id=p_replace and owner_id=requester and company_id=p_company and kind='company';
    if not found or p_kind <> 'company' then raise exception 'NOT_FOUND'; end if;
  end if;
  if (select count(*) from public.documents where owner_id=requester and kind=p_kind) >= 50 and p_replace is null then raise exception 'DOCUMENT_LIMIT'; end if;
  insert into public.documents(id, owner_id, company_id, kind, category, filename, size_bytes)
  values(p_id, requester, p_company, p_kind, p_category, p_filename, p_size);
  insert into public.processing_jobs(document_id, owner_id, company_id) values(p_id, requester, p_company);
  if p_kind='tender' then
    insert into public.tenders(owner_id,company_id,document_id,title) values(requester,p_company,p_id,p_filename)
    returning id into created_tender;
  end if;
  if p_replace is not null then delete from public.documents where id=p_replace and owner_id=requester; end if;
  return created_tender;
end $$;

create function public.bidbrief_delete(p_id uuid) returns void
language sql security definer set search_path='' as $$
  delete from public.documents where id=p_id and owner_id=auth.uid();
$$;

create function public.bidbrief_verify(p_id uuid,p_state text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if p_state not in ('verified','rejected','pending') then raise exception 'INVALID_STATE'; end if;
  update public.company_facts
  set verification=p_state, verified_at=case when p_state='verified' then now() else null end
  where id=p_id and owner_id=auth.uid() and verification is distinct from p_state;
end $$;

create function public.bidbrief_claim(p_id uuid) returns setof public.processing_jobs
language plpgsql security definer set search_path='' as $$
begin
  update public.processing_jobs set lease_id=gen_random_uuid(),lease_until=now()+interval '75 seconds',error=null,updated_at=now()
  where document_id=p_id and owner_id=auth.uid() and stage<>'done' and (lease_until is null or lease_until<now());
  if found then
    update public.documents set status='processing',updated_at=now() where id=p_id and owner_id=auth.uid();
    return query select * from public.processing_jobs where document_id=p_id and owner_id=auth.uid();
  end if;
end $$;

create function public.bidbrief_checkpoint(p_id uuid,p_lease uuid,p_operation text,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare job public.processing_jobs; doc public.documents; tender_key uuid;
begin
  select * into job from public.processing_jobs where document_id=p_id and owner_id=auth.uid()
    and lease_id=p_lease and lease_until>now() for update;
  if not found then raise exception 'EXPIRED_LEASE'; end if;
  select * into doc from public.documents where id=p_id and owner_id=auth.uid();
  if p_operation='fail' then
    update public.processing_jobs set error=left(p_data->>'message',300) where document_id=p_id;
    update public.documents set status='failed',updated_at=now() where id=p_id;
  elsif p_operation='ocr' and job.stage='parse' then
    update public.processing_jobs set stage='done',error='OCR is needed for this PDF. Upload a searchable copy.' where document_id=p_id;
    update public.documents set status='ocr_required',updated_at=now() where id=p_id;
  elsif p_operation='parse' and job.stage='parse' then
    insert into public.document_chunks(owner_id,company_id,document_id,ordinal,page,body)
    select job.owner_id,job.company_id,p_id,chunk.ordinal,chunk.page,chunk.body
    from jsonb_to_recordset(p_data->'chunks') as chunk(ordinal integer,page integer,body text);
    update public.documents set page_count=(p_data->>'pages')::integer,
      unreadable_pages=array(select value::integer from jsonb_array_elements_text(p_data->'unreadable')),
      updated_at=now() where id=p_id;
    update public.processing_jobs set total=jsonb_array_length(p_data->'chunks'),stage='extract' where document_id=p_id;
  elsif p_operation='extract' and job.stage='extract' then
    if (p_data->>'cursor')::integer <= job.cursor or (p_data->>'cursor')::integer > job.total then raise exception 'INVALID_CURSOR'; end if;
    update public.processing_jobs set findings=findings || (p_data->'items'),
      stage=case when (p_data->>'cursor')::integer=job.total then 'index' else stage end,
      cursor=case when (p_data->>'cursor')::integer=job.total then 0 else (p_data->>'cursor')::integer end
      where document_id=p_id;
  elsif p_operation='index' and job.stage='index' then
    if (p_data->>'cursor')::integer <= job.cursor or (p_data->>'cursor')::integer > job.total then raise exception 'INVALID_CURSOR'; end if;
    update public.document_chunks c set embedding=(e.embedding::text)::extensions.vector(768)
    from jsonb_to_recordset(p_data->'vectors') as e(ordinal integer,embedding jsonb)
    where c.document_id=p_id and c.ordinal=e.ordinal;
    update public.processing_jobs set cursor=(p_data->>'cursor')::integer where document_id=p_id;
  elsif p_operation='finalize' and job.stage='index' and (job.cursor=job.total or p_data->>'retrieval'='full_text') then
    if doc.kind='company' then
      insert into public.company_facts(owner_id,company_id,document_id,category,label,value,evidence,facts)
      select doc.owner_id,doc.company_id,p_id,f.category,f.label,f.value,f.evidence,f.facts
      from jsonb_to_recordset(p_data->'facts') as f(category text,label text,value text,evidence jsonb,facts jsonb)
      on conflict do nothing;
    else
      update public.tenders set title=coalesce(p_data->>'title',title), reference_number=p_data->>'reference',
        issuer=p_data->>'issuer', deadline=(p_data->>'deadline')::timestamptz, metadata=coalesce(p_data->'metadata','{}')
      where document_id=p_id returning id into tender_key;
      insert into public.tender_requirements(owner_id,company_id,tender_id,category,title,description,rule,evidence)
      select doc.owner_id,doc.company_id,tender_key,r.category,r.title,r.description,r.rule,r.evidence
      from jsonb_to_recordset(p_data->'requirements') as r(category text,title text,description text,rule jsonb,evidence jsonb)
      on conflict do nothing;
    end if;
    update public.documents set status='ready',updated_at=now() where id=p_id;
    update public.processing_jobs set stage='done',cursor=total,findings='[]',retrieval=p_data->>'retrieval' where document_id=p_id;
  else
    raise exception 'INVALID_TRANSITION';
  end if;
  update public.processing_jobs set lease_id=null,lease_until=null,updated_at=now() where document_id=p_id;
end $$;

create function public.bidbrief_search(p_document uuid,p_company uuid,p_tender uuid,p_query text,p_embedding extensions.vector(768) default null)
returns table(id bigint,page integer,body text)
language sql stable security invoker set search_path=public,extensions as $$
  with source as materialized (
    select c.id,c.page,c.body,c.search,c.embedding
    from public.document_chunks c
    join public.tenders t on t.document_id=c.document_id and t.company_id=c.company_id and t.owner_id=c.owner_id
    join public.documents d on d.id=c.document_id
    where c.document_id=p_document and c.company_id=p_company and t.id=p_tender and c.owner_id=auth.uid() and d.status='ready'
  ), lexical as (
    select s.id, row_number() over (order by ts_rank_cd(s.search,q.query) desc,s.id) as rank
    from source s cross join (
      select to_tsquery('english',coalesce(string_agg(quote_literal(word),' | '),'')) as query
      from unnest(tsvector_to_array(to_tsvector('english',left(p_query,600)))) as words(word)
    ) q
    where s.search @@ q.query order by ts_rank_cd(s.search,q.query) desc,s.id limit 18
  ), semantic as (
    select s.id, row_number() over (order by s.embedding <=> p_embedding,s.id) as rank
    from source s where p_embedding is not null and s.embedding is not null
    order by s.embedding <=> p_embedding,s.id limit 18
  )
  select s.id,s.page,s.body from source s
  left join lexical l on l.id=s.id left join semantic v on v.id=s.id
  where l.rank is not null or v.rank is not null
  order by coalesce(1.0/(40+l.rank),0)+coalesce(1.0/(40+v.rank),0) desc,s.id
  limit 8;
$$;

create function public.bidbrief_save_matches(p_tender uuid,p_revision bigint,p_rows jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare t public.tenders; revision bigint;
begin
  select * into t from public.tenders where id=p_tender and owner_id=auth.uid();
  if not found then raise exception 'NOT_FOUND'; end if;
  if not exists(select from public.documents where id=t.document_id and status='ready') then raise exception 'NOT_READY'; end if;
  select evidence_revision into revision from public.companies where id=t.company_id and owner_id=t.owner_id for update;
  if revision is distinct from p_revision then raise exception 'EVIDENCE_CHANGED'; end if;
  if jsonb_array_length(p_rows) <> (select count(*) from public.tender_requirements where tender_id=t.id) then raise exception 'INCOMPLETE_REPORT'; end if;
  delete from public.requirement_matches where tender_id=t.id;
  insert into public.requirement_matches(requirement_id,tender_id,owner_id,company_id,result,explanation,next_action,company_evidence)
  select r.requirement_id,t.id,t.owner_id,t.company_id,r.result,r.explanation,r.next_action,r.company_evidence
  from jsonb_to_recordset(p_rows) as r(requirement_id uuid,result text,explanation text,next_action text,company_evidence jsonb);
  update public.tenders set match_revision=revision,checked_at=now() where id=t.id;
end $$;

create function public.bidbrief_save_chat(p_tender uuid,p_question text,p_answer text,p_citations jsonb,p_retrieval text)
returns table(message_id bigint, sent_at timestamptz) language plpgsql security definer set search_path='' as $$
declare t public.tenders; chat_id uuid;
begin
  select * into t from public.tenders where id=p_tender and owner_id=auth.uid();
  if not found then raise exception 'NOT_FOUND'; end if;
  insert into public.chat_sessions(owner_id,company_id,tender_id) values(t.owner_id,t.company_id,t.id)
  on conflict(tender_id,owner_id) do nothing;
  select id into chat_id from public.chat_sessions where tender_id=t.id and owner_id=t.owner_id;
  return query insert into public.chat_messages(session_id,owner_id,company_id,question,answer,citations,retrieval)
  values(chat_id,t.owner_id,t.company_id,p_question,p_answer,p_citations,p_retrieval)
  returning chat_messages.id,chat_messages.created_at;
end $$;

do $$
declare fn regprocedure;
begin
  for fn in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname like 'bidbrief_%'
  loop
    execute format('revoke all on function %s from public, anon',fn);
    execute format('grant execute on function %s to authenticated',fn);
  end loop;
end $$;
commit;
