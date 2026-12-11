import { daysRunning } from "./parse";

export type AdAgeItem = { adId: string; startIso: string; isPartnership: boolean };
export type AdAgeRow = { adId: string; days: number; isPartnership: boolean };
export type AdAgeSummary = { sorted: AdAgeRow[]; creatorOver90: number };

export function summarizeAdAge(items: AdAgeItem[], today: string): AdAgeSummary {
  const sorted = items
    .map((i) => ({ adId: i.adId, days: daysRunning(i.startIso, today), isPartnership: i.isPartnership }))
    .sort((a, b) => b.days - a.days);
  return { sorted, creatorOver90: sorted.filter((r) => r.isPartnership && r.days > 90).length };
}
