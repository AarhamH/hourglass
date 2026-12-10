import { daysUntil, getRightsStatus, type RightsStatus } from "@hourglass/core";
import type { Row } from "@/lib/db/types";

export type AssetInput = Pick<Row<"assets">, "id" | "name" | "contract_id" | "creator_id">;
export type TermInput = Pick<
  Row<"rights_terms">,
  "id" | "contract_id" | "asset_id" | "usage_type" | "channels" | "start_date" | "end_date" | "confirmed_at"
>;
export type CreatorInput = Pick<Row<"creators">, "id" | "name" | "handle">;
export type ContractInput = Pick<Row<"contracts">, "id" | "creator_id">;

export type DashboardRow = {
  key: string;
  assetId: string;
  assetName: string;
  creatorName: string | null;
  creatorHandle: string | null;
  usageType: string | null;
  channels: string[];
  startDate: string | null;
  endDate: string | null;
  daysLeft: number | null;
  status: RightsStatus;
  confirmed: boolean;
  contractId: string;
};

/** A row whose term is confirmed and has an end date, so `daysLeft` is known. */
export type DatedRow = DashboardRow & { confirmed: true; daysLeft: number };

export function isConfirmedWithEndDate(row: DashboardRow): row is DatedRow {
  return row.confirmed && row.daysLeft !== null;
}

export type StatusFilter = "all" | "ok" | "expiring" | "expired" | "unconfirmed";

export type StatusCounts = { expired: number; expiring: number; ok: number };

export function buildDashboardRows({
  assets,
  terms,
  creators,
  contracts,
  today,
}: {
  assets: AssetInput[];
  terms: TermInput[];
  creators: CreatorInput[];
  contracts: ContractInput[];
  today: string;
}): DashboardRow[] {
  const creatorById = new Map(creators.map((c) => [c.id, c]));
  const contractById = new Map(contracts.map((c) => [c.id, c]));
  const rows: DashboardRow[] = [];

  for (const asset of assets) {
    const creatorId = asset.creator_id ?? contractById.get(asset.contract_id)?.creator_id ?? null;
    const creator = creatorId ? creatorById.get(creatorId) : undefined;
    const base = {
      assetId: asset.id,
      assetName: asset.name,
      creatorName: creator?.name ?? null,
      creatorHandle: creator?.handle ?? null,
      contractId: asset.contract_id,
    };
    const applicable = terms.filter(
      (t) => t.contract_id === asset.contract_id && (t.asset_id === null || t.asset_id === asset.id),
    );
    if (applicable.length === 0) {
      rows.push({
        ...base,
        key: `${asset.id}:none`,
        usageType: null,
        channels: [],
        startDate: null,
        endDate: null,
        daysLeft: null,
        status: "unknown",
        confirmed: false,
      });
      continue;
    }
    for (const t of applicable) {
      rows.push({
        ...base,
        key: `${asset.id}:${t.id}`,
        usageType: t.usage_type,
        channels: t.channels,
        startDate: t.start_date,
        endDate: t.end_date,
        daysLeft: t.end_date === null ? null : daysUntil(t.end_date, today),
        status: getRightsStatus({ endDate: t.end_date, today }),
        confirmed: t.confirmed_at !== null,
      });
    }
  }
  return rows;
}

export function compareDaysLeft(a: number | null, b: number | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

/** Default order: confirmed first, then days left ascending (no end date last). */
export function compareDefault(a: DashboardRow, b: DashboardRow): number {
  if (a.confirmed !== b.confirmed) return a.confirmed ? -1 : 1;
  return compareDaysLeft(a.daysLeft, b.daysLeft);
}

export function matchesText(row: DashboardRow, text: string): boolean {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  return [row.assetName, row.creatorName, row.creatorHandle].some((v) => v?.toLowerCase().includes(q));
}

export function matchesStatus(row: DashboardRow, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  if (filter === "unconfirmed") return !row.confirmed;
  return row.confirmed && row.status === filter;
}

export function summarize(rows: DashboardRow[]): StatusCounts {
  const out = { expired: 0, expiring: 0, ok: 0 };
  for (const r of rows) {
    if (!r.confirmed) continue;
    if (r.status === "expired") out.expired++;
    else if (r.status === "expiring") out.expiring++;
    else if (r.status === "ok") out.ok++;
  }
  return out;
}

/** The confirmed term that ends soonest (today or later), if any. */
export function nextToExpire(rows: DashboardRow[]): DatedRow | null {
  return (
    rows
      .filter(isConfirmedWithEndDate)
      .filter((r) => r.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft)[0] ?? null
  );
}

/** Share of the licence term still remaining, 0..1. Null when dates are missing. */
export function remainingShare(start: string | null, end: string | null, today: Date = new Date()): number | null {
  if (!start || !end) return null;
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return null;
  return Math.min(1, Math.max(0, (e - today.getTime()) / (e - s)));
}
