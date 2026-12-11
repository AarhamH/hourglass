-- Creator's-eye scans: the brand's live Meta Ad Library ads, captured by the extension and judged
-- against the rights ledger, so the brand sees what a creator (or a recovery service) would see.
create table public.creator_scans (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  created_by uuid references auth.users(id),
  page_url text not null,
  ad_count int not null check (ad_count >= 0),
  claimable_count int not null check (claimable_count >= 0),
  findings jsonb not null default '[]'::jsonb
);

create index creator_scans_org_id_created_at_idx on public.creator_scans (org_id, created_at desc);

alter table public.creator_scans enable row level security;

create policy creator_scans_select on public.creator_scans for select using (public.is_org_member(org_id));
create policy creator_scans_insert on public.creator_scans for insert with check (public.is_org_member(org_id));
create policy creator_scans_delete on public.creator_scans for delete using (public.is_org_member(org_id));
