-- Phase 2: ads, ad-to-asset links, subscriptions.

create table public.ads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  platform text not null default 'meta' check (platform in ('meta')),
  ad_id text not null,
  creative_id text,
  partnership_handle text,
  name text,
  status text not null default 'active' check (status in ('active','paused','archived')),
  created_by uuid references auth.users(id),
  unique (org_id, ad_id)
);

create table public.ad_asset_links (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  ad_id uuid not null references public.ads(id) on delete cascade,
  asset_id uuid not null references public.assets(id) on delete cascade,
  match_method text not null check (match_method in ('handle','ad_id','creative_id','manual','phash')),
  confidence numeric(3,2) not null check (confidence >= 0 and confidence <= 1),
  linked_by uuid references auth.users(id),
  unique (ad_id, asset_id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  org_id uuid not null unique references public.orgs(id) on delete cascade,
  stripe_customer_id text not null unique,
  stripe_subscription_id text unique,
  plan text not null check (plan in ('starter','growth','agency')),
  status text not null,
  current_period_end timestamptz
);

alter table public.orgs add column slack_webhook_url text;
alter table public.creators add column email text;

alter table public.alerts drop constraint alerts_kind_check;
alter table public.alerts add constraint alerts_kind_check
  check (kind in ('d30','d14','d3','expired','expired_running'));

create index ads_org_id_idx on public.ads (org_id);
create index ads_org_handle_idx on public.ads (org_id, partnership_handle);
create index ad_asset_links_org_id_idx on public.ad_asset_links (org_id);
create index ad_asset_links_asset_id_idx on public.ad_asset_links (asset_id);
create index subscriptions_org_id_idx on public.subscriptions (org_id);

alter table public.ads enable row level security;
alter table public.ad_asset_links enable row level security;
alter table public.subscriptions enable row level security;

create policy ads_select on public.ads for select using (public.is_org_member(org_id));
create policy ads_insert on public.ads for insert with check (public.is_org_member(org_id));
create policy ads_update on public.ads for update using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy ads_delete on public.ads for delete using (public.is_org_member(org_id));

create policy ad_asset_links_select on public.ad_asset_links for select using (public.is_org_member(org_id));
create policy ad_asset_links_insert on public.ad_asset_links for insert with check (public.is_org_member(org_id));
create policy ad_asset_links_update on public.ad_asset_links for update using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy ad_asset_links_delete on public.ad_asset_links for delete using (public.is_org_member(org_id));

create policy subscriptions_select on public.subscriptions for select using (public.is_org_member(org_id));

create policy orgs_update on public.orgs for update using (public.is_org_member(id)) with check (public.is_org_member(id));
