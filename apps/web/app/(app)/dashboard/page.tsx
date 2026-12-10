import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";
import { buildDashboardRows, summarize } from "@/lib/dashboard/rows";
import { RightsTable } from "@/components/dashboard/rights-table";
import { RightsTimeline } from "@/components/dashboard/rights-timeline";
import { NextUp, nextToExpire } from "@/components/dashboard/next-up";
import { timelineItems } from "@/lib/dashboard/timeline";
import { summaryLine } from "@/lib/dashboard/summary-line";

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

  const dateLabel = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-8">
      <header className="rise flex flex-wrap items-end justify-between gap-x-8 gap-y-6 border-b pb-8">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {orgName ? <span className="text-foreground">{orgName}</span> : null}
            {orgName ? <span className="mx-2 text-border">/</span> : null}
            {dateLabel}
          </p>
          <h1 className="text-5xl">Dashboard</h1>
          <p className="max-w-xl text-lg text-muted-foreground">{summaryLine(rows)}</p>
        </div>
        {rows.length > 0 ? <NextUp row={nextToExpire(rows)} /> : null}
      </header>
      {rows.length > 0 ? (
        <section
          className="rise rounded-xl border bg-card px-6 pt-5 pb-4 shadow-[0_1px_2px_rgb(36_34_58/0.05),0_12px_32px_-16px_rgb(36_34_58/0.12)]"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-base tracking-tight">Licence end dates</h2>
            <p className="text-xs text-muted-foreground">Last two weeks and the next 90 days</p>
          </div>
          <RightsTimeline items={timelineItems(rows)} />
        </section>
      ) : null}
      <RightsTable rows={rows} counts={counts} />
    </div>
  );
}
