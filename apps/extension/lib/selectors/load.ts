import { defaultMetaSelectors, metaSelectorsSchema, type MetaSelectors } from "@hourglass/schema";
import { SELECTORS_CACHE_TTL_MS, SELECTORS_PATH, appUrl } from "../config";

export const SELECTORS_STORAGE_KEY = "hg:selectors";

type StorageArea = {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
};

export type LoadSelectorsOptions = {
  fetchImpl?: typeof fetch;
  storage?: StorageArea;
  now?: () => number;
};

type CacheEntry = {
  fetchedAt: number;
  config: MetaSelectors;
};

function readCache(raw: unknown): CacheEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const { fetchedAt, config } = raw as { fetchedAt?: unknown; config?: unknown };
  if (typeof fetchedAt !== "number") return null;
  const parsed = metaSelectorsSchema.safeParse(config);
  return parsed.success ? { fetchedAt, config: parsed.data } : null;
}

export async function loadSelectors(opts: LoadSelectorsOptions = {}): Promise<MetaSelectors> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const storage = opts.storage ?? browser.storage.local;
  const now = opts.now ?? Date.now;

  let cached: CacheEntry | null;
  try {
    cached = readCache((await storage.get(SELECTORS_STORAGE_KEY))[SELECTORS_STORAGE_KEY]);
  } catch {
    cached = null;
  }
  if (cached && now() - cached.fetchedAt < SELECTORS_CACHE_TTL_MS) return cached.config;

  try {
    const res = await fetchImpl(appUrl(SELECTORS_PATH));
    if (!res.ok) throw new Error(`selectors ${res.status}`);
    const parsed = metaSelectorsSchema.safeParse(await res.json());
    if (!parsed.success) throw new Error("invalid selectors");
    const entry: CacheEntry = { fetchedAt: now(), config: parsed.data };
    try {
      await storage.set({ [SELECTORS_STORAGE_KEY]: entry });
    } catch {
      // caching is best-effort
    }
    return parsed.data;
  } catch {
    return cached?.config ?? defaultMetaSelectors;
  }
}
