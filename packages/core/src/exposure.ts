import { type AdStatus, isRunning } from "./ad-status.ts";
import { daysUntil } from "./dates.ts";
import { EXPIRING_WINDOW_DAYS } from "./status.ts";

/** Used when a term has no fee recorded: the typical UGC base fee and whitelisting rate (Hourglass-Plan.md §2). */
export const DEFAULT_BASE_FEE_CENTS = 150_000;
export const DEFAULT_MONTHLY_RATE_PERCENT = 30;

/** Creators price usage per 30 days, so a day of overrun costs a thirtieth of the monthly rate. */
const DAYS_PER_BILLING_MONTH = 30;

export type FeeDefaults = { baseFeeCents: number; monthlyRatePercent: number };

export type ExposureTerm = {
  id: string;
  assetId: string;
  endDate: string | null;
  baseFeeCents: number | null;
  monthlyRatePercent: number | null;
};

type Fees = { baseFeeCents: number; monthlyRatePercent: number; estimated: boolean };

/** A running asset whose rights have lapsed: what it has cost so far and what it adds each day. */
export type ExposureItem = Fees & {
  termId: string;
  assetId: string;
  endDate: string;
  daysOverrun: number;
  runningAdIds: string[];
  accruedCents: number;
  dailyCents: number;
};

/** A running asset whose rights lapse within the expiring window, before it starts accruing. */
export type UpcomingExposure = Fees & {
  termId: string;
  assetId: string;
  endDate: string;
  daysLeft: number;
  runningAdIds: string[];
  dailyCents: number;
};

export type ExposureReport = {
  /** Lapsed and still running, largest accrued amount first. */
  items: ExposureItem[];
  /** Lapsing within the expiring window and still running, soonest first. */
  upcoming: UpcomingExposure[];
  totalCents: number;
  dailyCents: number;
  /** How many items use the org's default fee because the term has none recorded. */
  estimatedCount: number;
};

export function dailyFeeCents(baseFeeCents: number, monthlyRatePercent: number): number {
  return (baseFeeCents * monthlyRatePercent) / 100 / DAYS_PER_BILLING_MONTH;
}

function feesFor(term: ExposureTerm, defaults: FeeDefaults): Fees {
  const estimated = term.baseFeeCents === null || term.monthlyRatePercent === null;
  return {
    baseFeeCents: term.baseFeeCents ?? defaults.baseFeeCents,
    monthlyRatePercent: term.monthlyRatePercent ?? defaults.monthlyRatePercent,
    estimated,
  };
}

/**
 * The current term of each asset: the one ending last. A renewal adds a later term, so older lapsed
 * terms on a renewed asset never count. An asset with any open-ended term (no end date) is skipped,
 * because there is nothing to measure an overrun against.
 */
function currentTerms(terms: ExposureTerm[]): (ExposureTerm & { endDate: string })[] {
  const byAsset = new Map<string, ExposureTerm[]>();
  for (const t of terms) byAsset.set(t.assetId, [...(byAsset.get(t.assetId) ?? []), t]);
  const current: (ExposureTerm & { endDate: string })[] = [];
  for (const group of byAsset.values()) {
    let latest: (ExposureTerm & { endDate: string }) | null = null;
    let openEnded = false;
    for (const t of group) {
      if (t.endDate === null) openEnded = true;
      else if (!latest || t.endDate > latest.endDate || (t.endDate === latest.endDate && t.id < latest.id)) {
        latest = { ...t, endDate: t.endDate };
      }
    }
    if (latest && !openEnded) current.push(latest);
  }
  return current;
}

/**
 * Estimated unpaid usage fees for ads running on lapsed rights, as of `today` (YYYY-MM-DD).
 * Each lapsed day costs base × monthly rate ÷ 30, the same pricing the renewal draft uses.
 * `terms` should be confirmed terms only.
 */
export function buildExposureReport({
  terms,
  links,
  ads,
  today,
  defaults,
}: {
  terms: ExposureTerm[];
  links: { adId: string; assetId: string }[];
  ads: { id: string; status: AdStatus }[];
  today: string;
  defaults: FeeDefaults;
}): ExposureReport {
  const running = new Set(ads.filter((a) => isRunning(a.status)).map((a) => a.id));
  const runningAdsByAsset = new Map<string, Set<string>>();
  for (const link of links) {
    if (!running.has(link.adId)) continue;
    const set = runningAdsByAsset.get(link.assetId) ?? new Set<string>();
    set.add(link.adId);
    runningAdsByAsset.set(link.assetId, set);
  }

  const items: ExposureItem[] = [];
  const upcoming: UpcomingExposure[] = [];
  for (const term of currentTerms(terms)) {
    const adIds = runningAdsByAsset.get(term.assetId);
    if (!adIds) continue;
    const runningAdIds = [...adIds].sort();
    const fees = feesFor(term, defaults);
    const daily = dailyFeeCents(fees.baseFeeCents, fees.monthlyRatePercent);
    const days = daysUntil(term.endDate, today);
    const base = { termId: term.id, assetId: term.assetId, endDate: term.endDate, runningAdIds, ...fees };
    if (days < 0) {
      const daysOverrun = -days;
      items.push({
        ...base,
        daysOverrun,
        accruedCents: Math.round(daily * daysOverrun),
        dailyCents: Math.round(daily),
      });
    } else if (days <= EXPIRING_WINDOW_DAYS) {
      upcoming.push({ ...base, daysLeft: days, dailyCents: Math.round(daily) });
    }
  }

  items.sort((a, b) => b.accruedCents - a.accruedCents || a.termId.localeCompare(b.termId));
  upcoming.sort((a, b) => a.daysLeft - b.daysLeft || a.termId.localeCompare(b.termId));
  return {
    items,
    upcoming,
    totalCents: items.reduce((sum, i) => sum + i.accruedCents, 0),
    dailyCents: items.reduce((sum, i) => sum + i.dailyCents, 0),
    estimatedCount: items.filter((i) => i.estimated).length,
  };
}
