import type { ScannedAd } from "@hourglass/core";
import type { MetaSelectors } from "@hourglass/schema";
import { parseStartedRunning } from "../ad-age/parse";
import { extract } from "../dom/extract";
import { scanAdLibrary } from "../dom/scan";

export type CreatorScanPayload = { pageUrl: string; ads: ScannedAd[] };

/** The server accepts this many ads per scan; a brand page rarely shows more at once. */
export const MAX_SCAN_ADS = 500;

/**
 * Reads every ad card on the current Ad Library page: only what is public, which is exactly what a
 * creator checking up on the brand would see.
 */
export function collectCreatorScan(root: ParentNode, cfg: MetaSelectors, pageUrl: string): CreatorScanPayload {
  const seen = new Set<string>();
  const ads: ScannedAd[] = [];
  for (const card of scanAdLibrary(root, cfg)) {
    if (seen.has(card.adId) || ads.length >= MAX_SCAN_ADS) continue;
    seen.add(card.adId);
    const handle = cfg.adLibrary.partnerHandle ? extract(card.el, cfg.adLibrary.partnerHandle) : null;
    ads.push({
      adId: card.adId,
      startedRunning: card.startedRunningText ? parseStartedRunning(card.startedRunningText) : null,
      partnerHandle: handle ? handle.slice(0, 100) : null,
      isPartnership: card.isPartnership || handle !== null,
    });
  }
  return { pageUrl, ads };
}
