import { MATCH_CONFIDENCE, suggestHandleLinks } from "@hourglass/core";
import type { Row } from "@/lib/db/types";

export type HandleLinkRow = {
  org_id: string;
  ad_id: string;
  asset_id: string;
  match_method: "handle";
  confidence: number;
};

/** Link rows to insert so each ad reaches the assets of the creator whose handle it carries. */
export function planHandleLinks({
  orgId,
  ads,
  assets,
  creators,
  existing,
}: {
  orgId: string;
  ads: Pick<Row<"ads">, "id" | "partnership_handle">[];
  assets: Pick<Row<"assets">, "id" | "creator_id">[];
  creators: Pick<Row<"creators">, "id" | "handle">[];
  existing: Pick<Row<"ad_asset_links">, "ad_id" | "asset_id">[];
}): HandleLinkRow[] {
  const handles = new Map(creators.map((c) => [c.id, c.handle]));
  const suggestions = suggestHandleLinks(
    ads.map((a) => ({ id: a.id, partnershipHandle: a.partnership_handle })),
    assets.map((a) => ({ id: a.id, creatorHandle: a.creator_id ? (handles.get(a.creator_id) ?? null) : null })),
    existing.map((e) => ({ adId: e.ad_id, assetId: e.asset_id })),
  );
  return suggestions.map((s) => ({
    org_id: orgId,
    ad_id: s.adId,
    asset_id: s.assetId,
    match_method: "handle",
    confidence: s.confidence,
  }));
}

export type ManualMethod = "ad_id" | "creative_id" | "manual";
export const MANUAL_METHODS: readonly ManualMethod[] = ["ad_id", "creative_id", "manual"];

export function isManualMethod(value: string): value is ManualMethod {
  return (MANUAL_METHODS as readonly string[]).includes(value);
}

export type ManualLinkRow = {
  org_id: string;
  ad_id: string;
  asset_id: string;
  match_method: ManualMethod;
  confidence: number;
  linked_by: string;
};

export function manualLinkRow({
  orgId,
  adId,
  assetId,
  method,
  userId,
}: {
  orgId: string;
  adId: string;
  assetId: string;
  method: ManualMethod;
  userId: string;
}): ManualLinkRow {
  return {
    org_id: orgId,
    ad_id: adId,
    asset_id: assetId,
    match_method: method,
    confidence: MATCH_CONFIDENCE[method],
    linked_by: userId,
  };
}

export type AutoLinkState = { ok: boolean; message?: string };
export const INITIAL_AUTO_LINK_STATE: AutoLinkState = { ok: false };

/** Confirmed end dates for an asset; `[null]` (unknown) when it has no confirmed term. */
export function assetEndDates(
  terms: { asset_id: string | null; end_date: string | null }[],
  assetId: string,
): (string | null)[] {
  const dates = terms.filter((t) => t.asset_id === assetId).map((t) => t.end_date);
  return dates.length > 0 ? dates : [null];
}
