import { getRightsStatus, type RightsStatus } from "./status.ts";

export type AdStatus = "active" | "paused" | "archived";
export type AdRightsStatus = RightsStatus | "expired_running" | "unlinked";

export function isRunning(status: AdStatus): boolean {
  return status === "active";
}

const SEVERITY: Record<RightsStatus, number> = { ok: 0, unknown: 1, expiring: 2, expired: 3 };

export function adRightsStatus({
  status,
  linkedEndDates,
  today,
}: {
  status: AdStatus;
  linkedEndDates: (string | null)[];
  today: string;
}): AdRightsStatus {
  if (linkedEndDates.length === 0) return "unlinked";
  let worst: RightsStatus = "ok";
  for (const endDate of linkedEndDates) {
    const s = getRightsStatus({ endDate, today });
    if (SEVERITY[s] > SEVERITY[worst]) worst = s;
  }
  return worst === "expired" && isRunning(status) ? "expired_running" : worst;
}

export function expiredRunningTermIds({
  terms,
  links,
  ads,
  today,
}: {
  terms: { id: string; assetId: string; endDate: string | null }[];
  links: { adId: string; assetId: string }[];
  ads: { id: string; status: AdStatus }[];
  today: string;
}): string[] {
  const running = new Set(ads.filter((a) => isRunning(a.status)).map((a) => a.id));
  const assetsRunning = new Set(links.filter((l) => running.has(l.adId)).map((l) => l.assetId));
  const ids = terms
    .filter((t) => getRightsStatus({ endDate: t.endDate, today }) === "expired" && assetsRunning.has(t.assetId))
    .map((t) => t.id);
  return [...new Set(ids)].sort();
}
