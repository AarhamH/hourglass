create table public.orgs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'owner' check (role in ('owner','member')),
  unique (org_id, user_id)
);

create table public.creators (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  name text not null,
  handle text,
  unique (org_id, handle)
);

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  creator_id uuid references public.creators(id),
  file_name text not null,
  storage_path text not null,
  extraction_status text not null default 'pending' check (extraction_status in ('pending','extracted','failed')),
  uploaded_by uuid references auth.users(id)
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  contract_id uuid not null references public.contracts(id) on delete cascade,
  creator_id uuid references public.creators(id),
  name text not null
);

create table public.rights_terms (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  contract_id uuid not null references public.contracts(id) on delete cascade,
  asset_id uuid references public.assets(id),
  usage_type text not null check (usage_type in ('organic','paid','whitelisting')),
  channels text[] not null default '{}',
  start_date date,
  end_date date,
  exclusivity boolean not null default false,
  exclusivity_scope text,
  fee_basis text,
  source_quote text not null,
  source_page int not null check (source_page >= 1),
  confirmed_by uuid references auth.users(id),
  confirmed_at timestamptz
);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  rights_term_id uuid not null references public.rights_terms(id) on delete cascade,
  kind text not null check (kind in ('d30','d14','d3','expired')),
  sent_at timestamptz,
  unique (rights_term_id, kind)
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb
);

create index members_org_id_idx on public.members (org_id);
create index creators_org_id_idx on public.creators (org_id);
create index contracts_org_id_idx on public.contracts (org_id);
create index assets_org_id_idx on public.assets (org_id);
create index rights_terms_org_id_idx on public.rights_terms (org_id);
create index alerts_org_id_idx on public.alerts (org_id);
create index audit_log_org_id_idx on public.audit_log (org_id);

create function public.is_org_member(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members m
    where m.org_id = p_org and m.user_id = auth.uid()
  );
$$;

alter table public.orgs enable row level security;
alter table public.members enable row level security;
alter table public.creators enable row level security;
alter table public.contracts enable row level security;
alter table public.assets enable row level security;
alter table public.rights_terms enable row level security;
alter table public.alerts enable row level security;
alter table public.audit_log enable row level security;

create policy orgs_select on public.orgs for select using (public.is_org_member(id));

create policy members_select on public.members for select using (public.is_org_member(org_id));
create policy members_insert on public.members for insert with check (public.is_org_member(org_id));
create policy members_update on public.members for update using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy members_delete on public.members for delete using (public.is_org_member(org_id));

create policy creators_select on public.creators for select using (public.is_org_member(org_id));
create policy creators_insert on public.creators for insert with check (public.is_org_member(org_id));
create policy creators_update on public.creators for update using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy creators_delete on public.creators for delete using (public.is_org_member(org_id));

create policy contracts_select on public.contracts for select using (public.is_org_member(org_id));
create policy contracts_insert on public.contracts for insert with check (public.is_org_member(org_id));
create policy contracts_update on public.contracts for update using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy contracts_delete on public.contracts for delete using (public.is_org_member(org_id));

create policy assets_select on public.assets for select using (public.is_org_member(org_id));
create policy assets_insert on public.assets for insert with check (public.is_org_member(org_id));
create policy assets_update on public.assets for update using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy assets_delete on public.assets for delete using (public.is_org_member(org_id));

create policy rights_terms_select on public.rights_terms for select using (public.is_org_member(org_id));
create policy rights_terms_insert on public.rights_terms for insert with check (public.is_org_member(org_id));
create policy rights_terms_update on public.rights_terms for update using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy rights_terms_delete on public.rights_terms for delete using (public.is_org_member(org_id));

create policy alerts_select on public.alerts for select using (public.is_org_member(org_id));

create policy audit_log_select on public.audit_log for select using (public.is_org_member(org_id));
create policy audit_log_insert on public.audit_log for insert with check (public.is_org_member(org_id));
