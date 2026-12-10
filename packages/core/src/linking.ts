import { normalizeHandle } from "./handles.ts";

export const MATCH_METHODS = ["handle", "ad_id", "creative_id", "manual"] as const;
export type MatchMethod = (typeof MATCH_METHODS)[number];

export const MATCH_CONFIDENCE: Record<MatchMethod, number> = {
  handle: 0.9,
  ad_id: 1,
  creative_id: 1,
  manual: 1,
};

export type HandleLinkSuggestion = { adId: string; assetId: string; matchMethod: "handle"; confidence: number };

export function suggestHandleLinks(
  ads: { id: string; partnershipHandle: string | null }[],
  assets: { id: string; creatorHandle: string | null }[],
  existing: { adId: string; assetId: string }[],
): HandleLinkSuggestion[] {
  const byHandle = new Map<string, string[]>();
  for (const a of assets) {
    const h = a.creatorHandle === null ? null : normalizeHandle(a.creatorHandle);
    if (h === null) continue;
    byHandle.set(h, [...(byHandle.get(h) ?? []), a.id]);
  }
  const seen = new Set(existing.map((e) => `${e.adId}\u0000${e.assetId}`));
  const out: HandleLinkSuggestion[] = [];
  for (const ad of ads) {
    const h = ad.partnershipHandle === null ? null : normalizeHandle(ad.partnershipHandle);
    if (h === null) continue;
    const ids = byHandle.get(h) ?? [];
    const confidence = ids.length === 1 ? MATCH_CONFIDENCE.handle : 0.5;
    for (const assetId of ids) {
      if (seen.has(`${ad.id}\u0000${assetId}`)) continue;
      out.push({ adId: ad.id, assetId, matchMethod: "handle", confidence });
    }
  }
  return out;
}
