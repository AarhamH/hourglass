create extension if not exists pgmq;

select pgmq.create('extract_contract');
select pgmq.create('hash_asset');
select pgmq.create('snapshot_audit');

create table public.asset_hashes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  asset_id uuid not null references public.assets(id) on delete cascade,
  frame_index int not null check (frame_index >= 0),
  hash bigint not null,
  unique (asset_id, frame_index)
);

create index asset_hashes_org_id_idx on public.asset_hashes (org_id);
create index asset_hashes_asset_id_idx on public.asset_hashes (asset_id);

alter table public.asset_hashes enable row level security;

create policy asset_hashes_select on public.asset_hashes for select
  using (public.is_org_member(org_id));

alter table public.assets add column video_path text;

-- Buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('asset-videos', 'asset-videos', false, 209715200, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update
  set public = false,
      file_size_limit = 209715200,
      allowed_mime_types = array['video/mp4', 'video/quicktime', 'video/webm'];

create policy asset_videos_objects_select on storage.objects for select
  using (bucket_id = 'asset-videos' and public.is_org_member(((storage.foldername(name))[1])::uuid));

create policy asset_videos_objects_insert on storage.objects for insert
  with check (bucket_id = 'asset-videos' and public.is_org_member(((storage.foldername(name))[1])::uuid));

create policy asset_videos_objects_delete on storage.objects for delete
  using (bucket_id = 'asset-videos' and public.is_org_member(((storage.foldername(name))[1])::uuid));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audit-snapshots', 'audit-snapshots', false, 20971520, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = 20971520,
      allowed_mime_types = array['application/pdf'];

create policy audit_snapshots_objects_select on storage.objects for select
  using (bucket_id = 'audit-snapshots' and public.is_org_member(((storage.foldername(name))[1])::uuid));

-- Worker role (login password is set out of band, never in git)
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'hourglass_worker') then
    create role hourglass_worker nologin;
  end if;
end $$;

grant usage on schema public to hourglass_worker;
grant usage on schema pgmq to hourglass_worker;
grant select, insert, update, delete on all tables in schema pgmq to hourglass_worker;
grant execute on all functions in schema pgmq to hourglass_worker;

grant select on public.orgs, public.creators, public.contracts, public.assets, public.rights_terms, public.ads to hourglass_worker;
grant insert, update on public.creators, public.assets, public.rights_terms to hourglass_worker;
grant update on public.contracts to hourglass_worker;
grant select, insert, delete on public.asset_hashes to hourglass_worker;
grant insert on public.audit_log to hourglass_worker;

create policy orgs_worker on public.orgs to hourglass_worker using (true) with check (true);
create policy creators_worker on public.creators to hourglass_worker using (true) with check (true);
create policy contracts_worker on public.contracts to hourglass_worker using (true) with check (true);
create policy assets_worker on public.assets to hourglass_worker using (true) with check (true);
create policy rights_terms_worker on public.rights_terms to hourglass_worker using (true) with check (true);
create policy ads_worker on public.ads to hourglass_worker using (true) with check (true);
create policy asset_hashes_worker on public.asset_hashes to hourglass_worker using (true) with check (true);
create policy audit_log_worker on public.audit_log to hourglass_worker using (true) with check (true);

-- Enqueue functions
create function public.enqueue_contract_extraction(p_contract_id uuid)
returns bigint
language plpgsql security definer set search_path = public, pgmq
as $$
declare
  v_org uuid;
  v_path text;
begin
  select org_id, storage_path into v_org, v_path from public.contracts where id = p_contract_id;
  if v_org is null or not public.is_org_member(v_org) then
    raise exception 'not allowed' using errcode = 'insufficient_privilege';
  end if;
  return (select pgmq.send(
    'extract_contract',
    jsonb_build_object('contract_id', p_contract_id, 'org_id', v_org, 'storage_path', v_path)
  ));
end;
$$;

create function public.enqueue_asset_hash(p_asset_id uuid, p_video_path text)
returns bigint
language plpgsql security definer set search_path = public, pgmq
as $$
declare
  v_org uuid;
begin
  select org_id into v_org from public.assets where id = p_asset_id;
  if v_org is null or not public.is_org_member(v_org) then
    raise exception 'not allowed' using errcode = 'insufficient_privilege';
  end if;
  if p_video_path is null or left(p_video_path, length(v_org::text) + 1) <> v_org::text || '/' then
    raise exception 'video path must start with the org id' using errcode = 'insufficient_privilege';
  end if;
  update public.assets set video_path = p_video_path where id = p_asset_id;
  return (select pgmq.send(
    'hash_asset',
    jsonb_build_object('asset_id', p_asset_id, 'org_id', v_org, 'video_path', p_video_path)
  ));
end;
$$;

create function public.enqueue_audit_snapshot(p_org_id uuid)
returns bigint
language plpgsql security definer set search_path = public, pgmq
as $$
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'not allowed' using errcode = 'insufficient_privilege';
  end if;
  return (select pgmq.send(
    'snapshot_audit',
    jsonb_build_object('org_id', p_org_id, 'requested_by', auth.uid())
  ));
end;
$$;

revoke execute on function public.enqueue_contract_extraction(uuid) from public, anon;
revoke execute on function public.enqueue_asset_hash(uuid, text) from public, anon;
revoke execute on function public.enqueue_audit_snapshot(uuid) from public, anon;
grant execute on function public.enqueue_contract_extraction(uuid) to authenticated;
grant execute on function public.enqueue_asset_hash(uuid, text) to authenticated;
grant execute on function public.enqueue_audit_snapshot(uuid) to authenticated;

create function public.match_asset_hashes(p_org_id uuid, p_hashes bigint[], p_max_distance int default 10)
returns table (asset_id uuid, best_distance int, matched_frames int)
language sql stable
as $$
  select
    h.asset_id,
    min(bit_count((h.hash # q.q)::bit(64)))::int as best_distance,
    count(distinct h.frame_index)::int as matched_frames
  from public.asset_hashes h
  cross join unnest(p_hashes) as q(q)
  where h.org_id = p_org_id
    and bit_count((h.hash # q.q)::bit(64)) <= p_max_distance
  group by h.asset_id
  order by best_distance, matched_frames desc;
$$;

grant execute on function public.match_asset_hashes(uuid, bigint[], int) to authenticated, hourglass_worker;
