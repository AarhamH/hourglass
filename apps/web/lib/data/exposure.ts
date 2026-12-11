import {
  type AdStatus,
  buildExposureReport,
  DEFAULT_BASE_FEE_CENTS,
  DEFAULT_MONTHLY_RATE_PERCENT,
  type ExposureItem,
  type ExposureReport,
  type ExposureTerm,
  type FeeDefaults,
  type UpcomingExposure,
} from "@hourglass/core";
import type { Session } from "@/lib/session";
import { unwrap, unwrapMaybe } from "./result";

export type ExposureAd = { id: string; label: string };

type Labels = { assetName: string; creatorName: string | null; ads: ExposureAd[] };

export type ExposureRow = ExposureItem & Labels;
export type UpcomingRow = UpcomingExposure & Labels;

export type ExposureView = Omit<ExposureReport, "items" | "upcoming"> & {
  items: ExposureRow[];
  upcoming: UpcomingRow[];
  defaults: FeeDefaults;
};

/** Postgres `numeric` can arrive as a string; fees are always plain numbers here. */
function toNumber(value: number | string | null): number | null {
  if (value === null) return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Estimated unpaid usage fees on ads running past their rights, as of `today` (YYYY-MM-DD). */
export async function loadExposure({ supabase, orgId }: Session, today: string): Promise<ExposureView> {
  const [org, ads, links, terms, assets, creators, contracts] = await Promise.all([
    supabase.from("orgs").select("default_base_fee_cents, default_monthly_rate_percent").eq("id", orgId).maybeSingle(),
    supabase.from("ads").select("id, ad_id, name, status").eq("org_id", orgId),
    supabase.from("ad_asset_links").select("ad_id, asset_id").eq("org_id", orgId),
    supabase
      .from("rights_terms")
      .select("id, contract_id, asset_id, end_date, base_fee_cents, monthly_rate_percent")
      .eq("org_id", orgId)
      .not("confirmed_at", "is", null),
    supabase.from("assets").select("id, name, contract_id, creator_id").eq("org_id", orgId),
    supabase.from("creators").select("id, name").eq("org_id", orgId),
    supabase.from("contracts").select("id, creator_id").eq("org_id", orgId),
  ]);
  const label = "Failed to load exposure";
  const orgRow = unwrapMaybe(org, label);
  const defaults: FeeDefaults = {
    baseFeeCents: toNumber(orgRow?.default_base_fee_cents ?? null) ?? DEFAULT_BASE_FEE_CENTS,
    monthlyRatePercent: toNumber(orgRow?.default_monthly_rate_percent ?? null) ?? DEFAULT_MONTHLY_RATE_PERCENT,
  };
  const adRows = unwrap(ads, label);
  const assetRows = unwrap(assets, label);
  const termRows = unwrap(terms, label);

  // A term without an asset covers every asset on its contract.
  const exposureTerms: ExposureTerm[] = assetRows.flatMap((asset) =>
    termRows
      .filter((t) => t.contract_id === asset.contract_id && (t.asset_id === null || t.asset_id === asset.id))
      .map((t) => ({
        id: t.id,
        assetId: asset.id,
        endDate: t.end_date,
        baseFeeCents: toNumber(t.base_fee_cents),
        monthlyRatePercent: toNumber(t.monthly_rate_percent),
      })),
  );

  const report = buildExposureReport({
    terms: exposureTerms,
    links: unwrap(links, label).map((l) => ({ adId: l.ad_id, assetId: l.asset_id })),
    ads: adRows.map((a) => ({ id: a.id, status: a.status as AdStatus })),
    today,
    defaults,
  });

  const adLabel = new Map(adRows.map((a) => [a.id, a.name ?? `Ad ${a.ad_id}`]));
  const assetById = new Map(assetRows.map((a) => [a.id, a]));
  const creatorName = new Map(unwrap(creators, label).map((c) => [c.id, c.name]));
  const contractCreator = new Map(unwrap(contracts, label).map((c) => [c.id, c.creator_id]));
  const labels = (assetId: string, adIds: string[]): Labels => {
    const asset = assetById.get(assetId);
    const creatorId = asset?.creator_id ?? (asset ? contractCreator.get(asset.contract_id) : null) ?? null;
    return {
      assetName: asset?.name ?? "Untitled asset",
      creatorName: creatorId ? (creatorName.get(creatorId) ?? null) : null,
      ads: adIds.map((id) => ({ id, label: adLabel.get(id) ?? id })),
    };
  };

  return {
    ...report,
    items: report.items.map((i) => ({ ...i, ...labels(i.assetId, i.runningAdIds) })),
    upcoming: report.upcoming.map((u) => ({ ...u, ...labels(u.assetId, u.runningAdIds) })),
    defaults,
  };
}
