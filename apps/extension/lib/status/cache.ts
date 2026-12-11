import { STATUS_CACHE_TTL_MS } from "../config";
import { createHttpStatusClient, type StatusClient } from "./client";
import type { AdStatusEntry, StatusFailureReason, StatusMap } from "./types";

type StorageArea = {
  get(keys: string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
};

type CacheRecord = { entry: AdStatusEntry | null; at: number };

export type CacheLookup = {
  fresh: Record<string, AdStatusEntry | null>;
  stale: Record<string, AdStatusEntry | null>;
  missing: string[];
};

export type StatusCache = {
  get(adIds: string[]): Promise<CacheLookup>;
  set(map: StatusMap, requestedIds: string[]): Promise<void>;
};

const key = (id: string): string => `hg:status:${id}`;

function isRecord(v: unknown): v is CacheRecord {
  return typeof v === "object" && v !== null && "at" in v && typeof v.at === "number" && "entry" in v;
}

export function createStatusCache(
  storage: StorageArea = browser.storage.session,
  now: () => number = Date.now,
): StatusCache {
  return {
    async get(adIds) {
      const stored = await storage.get(adIds.map(key));
      const out: CacheLookup = { fresh: {}, stale: {}, missing: [] };
      const t = now();
      for (const id of adIds) {
        const rec = stored[key(id)];
        if (!isRecord(rec)) {
          out.missing.push(id);
        } else if (t - rec.at < STATUS_CACHE_TTL_MS) {
          out.fresh[id] = rec.entry;
        } else {
          out.stale[id] = rec.entry;
        }
      }
      return out;
    },
    async set(map, requestedIds) {
      const at = now();
      const items: Record<string, CacheRecord> = {};
      for (const id of requestedIds) items[key(id)] = { entry: map[id] ?? null, at };
      for (const [id, entry] of Object.entries(map)) items[key(id)] = { entry, at };
      await storage.set(items);
    },
  };
}

export type GetStatusesResult =
  { ok: true; statuses: StatusMap; stale: boolean } | { ok: false; reason: StatusFailureReason };

function compact(...maps: Record<string, AdStatusEntry | null>[]): StatusMap {
  const out: StatusMap = {};
  for (const m of maps) for (const [id, e] of Object.entries(m)) if (e) out[id] = e;
  return out;
}

export async function getStatuses(
  adIds: string[],
  deps: { cache?: StatusCache; client?: StatusClient } = {},
): Promise<GetStatusesResult> {
  const cache = deps.cache ?? createStatusCache();
  const client = deps.client ?? createHttpStatusClient();
  const ids = [...new Set(adIds)];
  const { fresh, stale, missing } = await cache.get(ids);
  const toFetch = [...Object.keys(stale), ...missing];
  const cached = compact(fresh, stale);
  if (toFetch.length === 0) return { ok: true, statuses: cached, stale: false };

  const result = await client.fetchStatuses(toFetch);
  if (!result.ok) {
    // Serve what we have; only fail outright when nothing is cached.
    if (Object.keys(fresh).length + Object.keys(stale).length === 0) return result;
    return { ok: true, statuses: cached, stale: Object.keys(stale).length > 0 };
  }
  await cache.set(result.statuses, toFetch);
  return { ok: true, statuses: { ...compact(fresh), ...result.statuses }, stale: false };
}
