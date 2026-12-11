import {
  judgeScannedAds,
  type LedgerRights,
  latestRights,
  normalizeHandle,
  SCAN_VERDICTS,
  type ScanFinding,
  type ScanSummary,
  type ScanVerdict,
  summarizeFindings,
} from "@hourglass/core";
import type { Json } from "@/lib/db/database.types";
import type { CreatorScanRequest } from "@/lib/extension/creator-scan-request";
import type { Session } from "@/lib/session";
import { unwrap, unwrapMaybe } from "./result";

export type CreatorScanResult = { id: string; summary: ScanSummary };

export type CreatorScanReport = {
  id: string;
  createdAt: string;
  pageUrl: string;
  findings: ScanFinding[];
  summary: ScanSummary;
};

/**
 * Judges the ads a creator can see on the brand's Ad Library page against the ledger, saves the
 * result as evidence, and returns its id and counts.
 */
export async function runCreatorScan(
  { supabase, orgId, userId }: Session,
  request: CreatorScanRequest,
  today: string,
): Promise<CreatorScanResult> {
  const label = "Failed to run creator scan";
  const adIds = [...new Set(request.ads.map((a) => a.adId))];
  const [ads, links, terms, assets, creators, contracts] = await Promise.all([
    adIds.length
      ? supabase.from("ads").select("id, ad_id").eq("org_id", orgId).in("ad_id", adIds)
      : Promise.resolve({ data: [] as { id: string; ad_id: string }[], error: null }),
    supabase.from("ad_asset_links").select("ad_id, asset_id").eq("org_id", orgId),
    supabase
      .from("rights_terms")
      .select("contract_id, asset_id, end_date")
      .eq("org_id", orgId)
      .not("confirmed_at", "is", null),
    supabase.from("assets").select("id, contract_id, creator_id").eq("org_id", orgId),
    supabase.from("creators").select("id, handle").eq("org_id", orgId),
    supabase.from("contracts").select("id, creator_id").eq("org_id", orgId),
  ]);
  const termRows = unwrap(terms, label);
  const assetRows = unwrap(assets, label);
  const contractCreator = new Map(unwrap(contracts, label).map((c) => [c.id, c.creator_id]));

  // A term without an asset covers every asset on its contract, as on the dashboard.
  const endDatesFor = (asset: { id: string; contract_id: string }): (string | null)[] =>
    termRows
      .filter((t) => t.contract_id === asset.contract_id && (t.asset_id === null || t.asset_id === asset.id))
      .map((t) => t.end_date);

  const assetById = new Map(assetRows.map((a) => [a.id, a]));
  const assetsByAd = new Map<string, string[]>();
  for (const l of unwrap(links, label)) assetsByAd.set(l.ad_id, [...(assetsByAd.get(l.ad_id) ?? []), l.asset_id]);

  const byAdId = new Map<string, LedgerRights>();
  for (const ad of unwrap(ads, label)) {
    const linked = (assetsByAd.get(ad.id) ?? []).flatMap((id) => {
      const asset = assetById.get(id);
      return asset ? [asset] : [];
    });
    if (linked.length === 0) continue;
    byAdId.set(ad.ad_id, latestRights(linked.flatMap(endDatesFor)));
  }

  const assetsByCreator = new Map<string, typeof assetRows>();
  for (const a of assetRows) {
    const creatorId = a.creator_id ?? contractCreator.get(a.contract_id) ?? null;
    if (creatorId) assetsByCreator.set(creatorId, [...(assetsByCreator.get(creatorId) ?? []), a]);
  }
  const byHandle = new Map<string, LedgerRights>();
  for (const c of unwrap(creators, label)) {
    const handle = c.handle ? normalizeHandle(c.handle) : null;
    if (!handle) continue;
    const dates = (assetsByCreator.get(c.id) ?? []).flatMap(endDatesFor);
    const rights = latestRights(dates);
    const prior = byHandle.get(handle);
    // Two creator rows can share a handle; keep whichever gives the brand the most cover.
    byHandle.set(handle, prior ? latestRights([...asDates(prior), ...asDates(rights)]) : rights);
  }

  const { findings, summary } = judgeScannedAds({ ads: request.ads, byAdId, byHandle, today });
  const saved = unwrapMaybe(
    await supabase
      .from("creator_scans")
      .insert({
        org_id: orgId,
        created_by: userId,
        page_url: request.pageUrl,
        ad_count: summary.total,
        claimable_count: summary.claimable,
        findings: findings as unknown as Json,
      })
      .select("id")
      .single(),
    "Failed to save creator scan",
  );
  if (!saved) throw new Error("Failed to save creator scan: no row returned");
  return { id: saved.id, summary };
}

function asDates(r: LedgerRights): (string | null)[] {
  if (r.kind === "none") return [];
  return r.kind === "open" ? [null] : [r.endDate];
}

function isFinding(value: unknown): value is ScanFinding {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.adId === "string" && SCAN_VERDICTS.includes(v.verdict as ScanVerdict);
}

/** A saved scan for the report page, or null when it doesn't exist or belongs to another org. */
export async function loadCreatorScan({ supabase, orgId }: Session, id: string): Promise<CreatorScanReport | null> {
  const row = unwrapMaybe(
    await supabase
      .from("creator_scans")
      .select("id, created_at, page_url, findings")
      .eq("org_id", orgId)
      .eq("id", id)
      .maybeSingle(),
    "Failed to load creator scan",
  );
  if (!row) return null;
  const findings = Array.isArray(row.findings) ? row.findings.filter(isFinding) : [];
  return {
    id: row.id,
    createdAt: row.created_at,
    pageUrl: row.page_url,
    findings,
    summary: summarizeFindings(findings),
  };
}
