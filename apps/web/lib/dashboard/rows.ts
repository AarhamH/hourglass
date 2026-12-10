import { daysUntil, getRightsStatus, type RightsStatus } from "@hourglass/core";

export type AssetInput = { id: string; name: string; contract_id: string; creator_id: string | null };
export type TermInput = {
  id: string;
  contract_id: string;
  asset_id: string | null;
  usage_type: string;
  channels: string[];
  start_date: string | null;
  end_date: string | null;
  confirmed_at: string | null;
};
export type CreatorInput = { id: string; name: string; handle: string | null };
export type ContractInput = { id: string; creator_id: string | null };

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

export type StatusFilter = "all" | "ok" | "expiring" | "expired" | "unconfirmed";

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

export function summarize(rows: DashboardRow[]): { expired: number; expiring: number; ok: number } {
  const out = { expired: 0, expiring: 0, ok: 0 };
  for (const r of rows) {
    if (!r.confirmed) continue;
    if (r.status === "expired") out.expired++;
    else if (r.status === "expiring") out.expiring++;
    else if (r.status === "ok") out.ok++;
  }
  return out;
}
