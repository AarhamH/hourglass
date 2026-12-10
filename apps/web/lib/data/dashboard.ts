import { buildDashboardRows, type DashboardRow } from "@/lib/dashboard/rows";
import type { Session } from "@/lib/session";
import { unwrap } from "./result";

/** Every asset × term row for the dashboard, as of `today` (YYYY-MM-DD). */
export async function loadDashboardRows({ supabase, orgId }: Session, today: string): Promise<DashboardRow[]> {
  const [assets, terms, creators, contracts] = await Promise.all([
    supabase.from("assets").select("id, name, contract_id, creator_id").eq("org_id", orgId),
    supabase
      .from("rights_terms")
      .select("id, contract_id, asset_id, usage_type, channels, start_date, end_date, confirmed_at")
      .eq("org_id", orgId),
    supabase.from("creators").select("id, name, handle").eq("org_id", orgId),
    supabase.from("contracts").select("id, creator_id").eq("org_id", orgId),
  ]);
  const label = "Failed to load dashboard";
  return buildDashboardRows({
    assets: unwrap(assets, label),
    terms: unwrap(terms, label),
    creators: unwrap(creators, label),
    contracts: unwrap(contracts, label),
    today,
  });
}
