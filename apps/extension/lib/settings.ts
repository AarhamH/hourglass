export type Settings = { statusBadges: boolean; adAge: boolean };

const KEY = "hg:settings";
const DEFAULTS: Settings = { statusBadges: true, adAge: true };

function normalize(raw: unknown): Settings {
  const out = { ...DEFAULTS };
  if (typeof raw === "object" && raw !== null) {
    const r = raw as Record<string, unknown>;
    if (typeof r.statusBadges === "boolean") out.statusBadges = r.statusBadges;
    if (typeof r.adAge === "boolean") out.adAge = r.adAge;
  }
  return out;
}

export async function getSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get(KEY);
  return normalize(stored[KEY]);
}

export async function setSettings(partial: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...partial };
  await browser.storage.local.set({ [KEY]: next });
  return next;
}

export function onSettingsChanged(cb: (settings: Settings) => void): () => void {
  const listener = (changes: Record<string, { newValue?: unknown } | undefined>, area: string): void => {
    if (area === "local" && KEY in changes) cb(normalize(changes[KEY]?.newValue));
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}
