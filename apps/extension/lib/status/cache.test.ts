import { fakeBrowser } from "wxt/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STATUS_CACHE_TTL_MS } from "../config";
import { createStatusCache, getStatuses } from "./cache";
import type { StatusClient } from "./client";
import type { AdStatusEntry, StatusResult } from "./types";

const entry: AdStatusEntry = { status: "expired", endDate: "2026-01-01", adUrl: "http://x/ads/1" };

function setup(): {
  clock: { t: number };
  cache: ReturnType<typeof createStatusCache>;
  fetchStatuses: ReturnType<typeof vi.fn>;
  client: StatusClient;
} {
  const clock = { t: 1_000_000 };
  const cache = createStatusCache(fakeBrowser.storage.session, () => clock.t);
  const fetchStatuses = vi.fn(async (ids: string[]): Promise<StatusResult> => ({
    ok: true as const,
    statuses: ids.includes("1") ? { "1": entry } : {},
  }));
  const client: StatusClient = { fetchStatuses };
  return { clock, cache, fetchStatuses, client };
}

describe("getStatuses", () => {
  beforeEach(() => fakeBrowser.reset());

  it("fetches missing ids once, then serves fresh hits with zero calls", async () => {
    const { cache, client, fetchStatuses } = setup();
    const first = await getStatuses(["1", "2"], { cache, client });
    expect(first).toEqual({ ok: true, statuses: { "1": entry }, stale: false });
    expect(fetchStatuses).toHaveBeenCalledTimes(1);
    await getStatuses(["1", "2"], { cache, client });
    expect(fetchStatuses).toHaveBeenCalledTimes(1); // "2" cached as null, not re-requested
  });

  it("refetches entries older than the TTL", async () => {
    const { cache, client, fetchStatuses, clock } = setup();
    await getStatuses(["1"], { cache, client });
    clock.t += STATUS_CACHE_TTL_MS + 1;
    await getStatuses(["1"], { cache, client });
    expect(fetchStatuses).toHaveBeenCalledTimes(2);
    expect(fetchStatuses).toHaveBeenLastCalledWith(["1"]);
  });

  it("returns stale entries with stale=true when refresh fails", async () => {
    const { cache, clock } = setup();
    await cache.set({ "1": entry }, ["1"]);
    clock.t += STATUS_CACHE_TTL_MS + 1;
    const client: StatusClient = { fetchStatuses: async () => ({ ok: false, reason: "network" }) };
    expect(await getStatuses(["1"], { cache, client })).toEqual({
      ok: true,
      statuses: { "1": entry },
      stale: true,
    });
  });

  it("propagates failure when nothing is cached", async () => {
    const { cache } = setup();
    const client: StatusClient = {
      fetchStatuses: async () => ({ ok: false, reason: "unauthenticated" }),
    };
    expect(await getStatuses(["1"], { cache, client })).toEqual({
      ok: false,
      reason: "unauthenticated",
    });
  });
});
