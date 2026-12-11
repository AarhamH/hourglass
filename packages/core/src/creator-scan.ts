import { daysUntil } from "./dates.ts";
import { normalizeHandle } from "./handles.ts";
import { EXPIRING_WINDOW_DAYS } from "./status.ts";

/** One ad card as the public Meta Ad Library shows it, which is all a creator can see too. */
export type ScannedAd = {
  adId: string;
  /** YYYY-MM-DD from "Started running on …", or null when the card didn't show it. */
  startedRunning: string | null;
  partnerHandle: string | null;
  isPartnership: boolean;
};

/** What the brand's ledger says about an ad or creator: the end of the latest rights term. */
export type LedgerRights =
  | { kind: "none" }
  | { kind: "open" } // a term with no end date
  | { kind: "ends"; endDate: string };

/**
 * - `claimable`: the ledger says the rights ended, yet the ad is live. A creator can invoice for this today.
 * - `no_rights`: a creator partnership ad with no rights on file at all.
 * - `expiring`: live and covered, but the rights end within the expiring window.
 * - `covered`: live and covered.
 * - `not_creator`: no partnership and not linked to any creator asset; out of scope.
 */
export type ScanVerdict = "claimable" | "no_rights" | "expiring" | "covered" | "not_creator";

export type ScanFinding = ScannedAd & {
  verdict: ScanVerdict;
  /** Where the verdict came from: a tracked ad's linked assets, or the creator's handle. */
  matchedBy: "ad" | "handle" | null;
  rightsEndDate: string | null;
  daysPastEnd: number | null;
  daysRunning: number | null;
};

export type ScanSummary = Record<ScanVerdict, number> & { total: number };

const ORDER: Record<ScanVerdict, number> = { claimable: 0, no_rights: 1, expiring: 2, covered: 3, not_creator: 4 };

export function adLibraryUrl(adId: string): string {
  return `https://www.facebook.com/ads/library/?id=${encodeURIComponent(adId)}`;
}

/** Combine several terms into the rights that apply now: open-ended wins, otherwise the latest end date. */
export function latestRights(endDates: (string | null)[]): LedgerRights {
  if (endDates.length === 0) return { kind: "none" };
  if (endDates.some((d) => d === null)) return { kind: "open" };
  const latest = (endDates as string[]).reduce((a, b) => (b > a ? b : a));
  return { kind: "ends", endDate: latest };
}

function judge(rights: LedgerRights, today: string): Pick<ScanFinding, "verdict" | "rightsEndDate" | "daysPastEnd"> {
  if (rights.kind === "open") return { verdict: "covered", rightsEndDate: null, daysPastEnd: null };
  if (rights.kind === "none") return { verdict: "no_rights", rightsEndDate: null, daysPastEnd: null };
  const days = daysUntil(rights.endDate, today);
  if (days < 0) return { verdict: "claimable", rightsEndDate: rights.endDate, daysPastEnd: -days };
  return {
    verdict: days <= EXPIRING_WINDOW_DAYS ? "expiring" : "covered",
    rightsEndDate: rights.endDate,
    daysPastEnd: null,
  };
}

/**
 * Sees the brand's live ads the way a creator (or a recovery service) would, then checks each one
 * against the ledger. An ad tracked and linked in Hourglass is judged by its linked assets; otherwise
 * a partnership ad is judged by every term on file for the creator whose handle it carries.
 * Results are ordered worst first.
 */
export function judgeScannedAds({
  ads,
  byAdId,
  byHandle,
  today,
}: {
  ads: ScannedAd[];
  /** Rights for ads the brand tracks and has linked to assets, keyed by platform ad ID. */
  byAdId: Map<string, LedgerRights>;
  /** Rights for each creator on file, keyed by normalised handle. */
  byHandle: Map<string, LedgerRights>;
  today: string;
}): { findings: ScanFinding[]; summary: ScanSummary } {
  const seen = new Set<string>();
  const findings: ScanFinding[] = [];
  for (const ad of ads) {
    if (seen.has(ad.adId)) continue;
    seen.add(ad.adId);
    const daysRunning = ad.startedRunning ? Math.max(0, -daysUntil(ad.startedRunning, today)) + 1 : null;
    const handle = ad.partnerHandle ? normalizeHandle(ad.partnerHandle) : null;
    const tracked = byAdId.get(ad.adId);
    if (tracked && tracked.kind !== "none") {
      findings.push({ ...ad, ...judge(tracked, today), matchedBy: "ad", daysRunning });
    } else if (handle && byHandle.has(handle)) {
      findings.push({
        ...ad,
        ...judge(byHandle.get(handle) ?? { kind: "none" }, today),
        matchedBy: "handle",
        daysRunning,
      });
    } else if (ad.isPartnership || handle) {
      findings.push({ ...ad, ...judge({ kind: "none" }, today), matchedBy: null, daysRunning });
    } else {
      findings.push({
        ...ad,
        verdict: "not_creator",
        matchedBy: null,
        rightsEndDate: null,
        daysPastEnd: null,
        daysRunning,
      });
    }
  }
  findings.sort(
    (a, b) =>
      ORDER[a.verdict] - ORDER[b.verdict] ||
      (b.daysPastEnd ?? 0) - (a.daysPastEnd ?? 0) ||
      (b.daysRunning ?? 0) - (a.daysRunning ?? 0) ||
      a.adId.localeCompare(b.adId),
  );
  return { findings, summary: summarizeFindings(findings) };
}

/** Count of findings per verdict. */
export function summarizeFindings(findings: Pick<ScanFinding, "verdict">[]): ScanSummary {
  const summary: ScanSummary = {
    total: findings.length,
    claimable: 0,
    no_rights: 0,
    expiring: 0,
    covered: 0,
    not_creator: 0,
  };
  for (const f of findings) summary[f.verdict] += 1;
  return summary;
}

export const SCAN_VERDICTS: readonly ScanVerdict[] = ["claimable", "no_rights", "expiring", "covered", "not_creator"];
