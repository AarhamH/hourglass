import type { MetaSelectors } from "@hourglass/schema";
import { extract } from "./extract";

export type LibraryAd = {
  el: Element;
  adId: string;
  startedRunningText: string | null;
  isPartnership: boolean;
};

export type ManagerRow = {
  row: Element;
  adId: string;
};

export type PageKind = "adLibrary" | "adsManager";

export function scanAdLibrary(root: ParentNode, cfg: MetaSelectors): LibraryAd[] {
  const out: LibraryAd[] = [];
  for (const el of root.querySelectorAll(cfg.adLibrary.card)) {
    const adId = extract(el, cfg.adLibrary.adId);
    if (!adId) continue;
    out.push({
      el,
      adId,
      startedRunningText: extract(el, cfg.adLibrary.startedRunning),
      isPartnership: extract(el, cfg.adLibrary.partnership) !== null,
    });
  }
  return out;
}

export function scanAdsManager(root: ParentNode, cfg: MetaSelectors): ManagerRow[] {
  const out: ManagerRow[] = [];
  for (const row of root.querySelectorAll(cfg.adsManager.row)) {
    const adId = extract(row, cfg.adsManager.adId);
    if (adId) out.push({ row, adId });
  }
  return out;
}

export function detectPage(loc: Pick<Location, "hostname" | "pathname">): PageKind | null {
  const host = loc.hostname.replace(/^www\./, "");
  if (host === "facebook.com" && loc.pathname.startsWith("/ads/library")) return "adLibrary";
  if (host === "adsmanager.facebook.com") return "adsManager";
  if (host === "facebook.com" && loc.pathname.startsWith("/adsmanager")) return "adsManager";
  return null;
}
