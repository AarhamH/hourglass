const envAppUrl = (import.meta.env as Record<string, string | undefined>).WXT_HOURGLASS_APP_URL;
const rawAppUrl = envAppUrl ?? "http://localhost:3000";

export const APP_URL: string = rawAppUrl.replace(/\/+$/, "");
export const STATUS_PATH = "/api/extension/ad-status";
export const SELECTORS_PATH = "/extension/selectors.json";
export const CREATOR_SCAN_PATH = "/api/extension/creator-scan";
export const STATUS_CACHE_TTL_MS = 5 * 60_000;
export const SELECTORS_CACHE_TTL_MS = 24 * 60 * 60_000;
export const OBSERVER_DEBOUNCE_MS = 300;
export const MAX_BATCH = 200;

export function appUrl(path: string): string {
  return `${APP_URL}/${path.replace(/^\/+/, "")}`;
}
