import { defaultMetaSelectors } from "@hourglass/schema";
import { describe, expect, it, vi } from "vitest";
import { SELECTORS_CACHE_TTL_MS } from "../config";
import { SELECTORS_STORAGE_KEY, loadSelectors } from "./load";

function memStorage(init: Record<string, unknown> = {}) {
  const data = { ...init };
  return {
    data,
    get: async (k: string) => ({ [k]: data[k] }),
    set: async (items: Record<string, unknown>) => void Object.assign(data, items),
  };
}
const remote = {
  ...structuredClone(defaultMetaSelectors),
  adLibrary: { ...defaultMetaSelectors.adLibrary, card: "article.remote" },
};
const okFetch = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body)));

describe("loadSelectors", () => {
  it("uses valid remote and caches it", async () => {
    const storage = memStorage();
    const cfg = await loadSelectors({ fetchImpl: okFetch(remote), storage, now: () => 1000 });
    expect(cfg.adLibrary.card).toBe("article.remote");
    expect(storage.data[SELECTORS_STORAGE_KEY]).toBeDefined();
  });
  it("uses fresh cache without fetching", async () => {
    const storage = memStorage({ [SELECTORS_STORAGE_KEY]: { fetchedAt: 1000, config: remote } });
    const f = okFetch(defaultMetaSelectors);
    const cfg = await loadSelectors({ fetchImpl: f, storage, now: () => 2000 });
    expect(cfg.adLibrary.card).toBe("article.remote");
    expect(f).not.toHaveBeenCalled();
  });
  it("invalid remote never replaces valid cache", async () => {
    const storage = memStorage({ [SELECTORS_STORAGE_KEY]: { fetchedAt: 0, config: remote } });
    const cfg = await loadSelectors({
      fetchImpl: okFetch({ version: 1, junk: true }),
      storage,
      now: () => SELECTORS_CACHE_TTL_MS + 1,
    });
    expect(cfg.adLibrary.card).toBe("article.remote");
    expect((storage.data[SELECTORS_STORAGE_KEY] as { fetchedAt: number }).fetchedAt).toBe(0);
  });
  it("falls back to default on failure with no cache", async () => {
    const f = vi.fn(async () => {
      throw new Error("net");
    });
    const a = await loadSelectors({ fetchImpl: f, storage: memStorage(), now: () => 1 });
    expect(a).toEqual(defaultMetaSelectors);
    const b = await loadSelectors({
      fetchImpl: okFetch("nope"),
      storage: memStorage(),
      now: () => 1,
    });
    expect(b).toEqual(defaultMetaSelectors);
  });
});
