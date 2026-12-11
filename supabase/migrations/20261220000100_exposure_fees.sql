-- Fees behind the exposure report: what each lapsed-but-running asset costs per day.
-- Per-term values override the org defaults, which start at a typical UGC base fee ($1,500)
-- and whitelisting rate (30% per month). Existing RLS on orgs and rights_terms covers these columns.

alter table public.rights_terms
  add column base_fee_cents integer check (base_fee_cents is null or base_fee_cents >= 0),
  add column monthly_rate_percent numeric(5,2)
    check (monthly_rate_percent is null or (monthly_rate_percent >= 0 and monthly_rate_percent <= 100));

alter table public.orgs
  add column default_base_fee_cents integer not null default 150000 check (default_base_fee_cents >= 0),
  add column default_monthly_rate_percent numeric(5,2) not null default 30
    check (default_monthly_rate_percent >= 0 and default_monthly_rate_percent <= 100);
