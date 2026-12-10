import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";
import { buildDashboardRows, summarize } from "@/lib/dashboard/rows";
import { RightsTable } from "@/components/dashboard/rights-table";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { orgId, orgName } = await getCurrentOrg(supabase);

  const [assets, terms, creators, contracts] = await Promise.all([
    supabase.from("assets").select("id, name, contract_id, creator_id").eq("org_id", orgId),
    supabase
      .from("rights_terms")
      .select("id, contract_id, asset_id, usage_type, channels, start_date, end_date, confirmed_at")
      .eq("org_id", orgId),
    supabase.from("creators").select("id, name, handle").eq("org_id", orgId),
    supabase.from("contracts").select("id, creator_id").eq("org_id", orgId),
  ]);
  const failed = [assets, terms, creators, contracts].find((r) => r.error);
  if (failed?.error) throw new Error(`Failed to load dashboard: ${failed.error.message}`);

  const today = new Date().toISOString().slice(0, 10);
  const rows = buildDashboardRows({
    assets: assets.data ?? [],
    terms: terms.data ?? [],
    creators: creators.data ?? [],
    contracts: contracts.data ?? [],
    today,
  });
  const counts = summarize(rows);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        {orgName ? <p className="text-muted-foreground">{orgName}</p> : null}
      </div>
      <div className="flex gap-4 text-sm">
        <span>Expired: {counts.expired}</span>
        <span>Expiring: {counts.expiring}</span>
        <span>OK: {counts.ok}</span>
      </div>
      <RightsTable rows={rows} />
    </div>
  );
}
