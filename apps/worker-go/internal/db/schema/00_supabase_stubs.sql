-- Minimal stand-ins for Supabase-managed objects that migrations reference.
-- App tables are never declared here; they come from supabase/migrations.
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;

create schema storage;
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key,
  bucket_id text,
  name text
);
create function storage.foldername(name text) returns text[] language sql as $$ select null::text[] $$;

create schema cron;
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql as $$ select 0::bigint $$;

create schema net;
create function net.http_post(url text, body jsonb default '{}', headers jsonb default '{}') returns bigint language sql as $$ select 0::bigint $$;

create schema pgmq;
create function pgmq.create(queue_name text) returns void language sql as $$ select $$;
create function pgmq.send(queue_name text, msg jsonb) returns bigint language sql as $$ select 0::bigint $$;
create function pgmq.read(queue_name text, vt integer, qty integer) returns setof text language sql as $$ select null::text where false $$;
create function pgmq.archive(queue_name text, msg_id bigint) returns boolean language sql as $$ select true $$;
