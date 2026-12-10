import { normalizeHandle } from "@hourglass/core";

export const MAX_PASTE_ROWS = 200;

export type PastedAd = {
  adId: string;
  creativeId: string | null;
  partnershipHandle: string | null;
  name: string | null;
};
export type PasteError = { line: number; message: string };
export type AdPasteResult = { rows: PastedAd[]; errors: PasteError[] };

const ID_PATTERN = /^\d{5,25}$/;

/** Parses one ad per line: `ad_id[, creative_id[, handle[, name]]]`, comma or tab separated. */
export function parseAdPaste(text: string): AdPasteResult {
  const rows: PastedAd[] = [];
  const errors: PasteError[] = [];
  const seen = new Set<string>();
  const lines = text.split(/\r?\n/);

  for (const [index, raw] of lines.entries()) {
    if (raw.trim() === "") continue;
    const line = index + 1;
    if (rows.length >= MAX_PASTE_ROWS) {
      errors.push({ line, message: `Only the first ${MAX_PASTE_ROWS} ads are imported at once.` });
      break;
    }
    const sep = raw.includes("\t") ? "\t" : ",";
    const [adId = "", creativeRaw = "", handleRaw = "", ...nameParts] = raw.split(sep).map((p) => p.trim());
    const nameRaw = nameParts.join(sep === "," ? ", " : "\t").trim();

    if (!ID_PATTERN.test(adId)) {
      errors.push({ line, message: "Ad ID must be 5 to 25 digits." });
      continue;
    }
    if (creativeRaw !== "" && !ID_PATTERN.test(creativeRaw)) {
      errors.push({ line, message: "Creative ID must be 5 to 25 digits." });
      continue;
    }
    let partnershipHandle: string | null = null;
    if (handleRaw !== "") {
      partnershipHandle = normalizeHandle(handleRaw);
      if (partnershipHandle === null) {
        errors.push({ line, message: `"${handleRaw}" is not a valid handle.` });
        continue;
      }
    }
    if (seen.has(adId)) continue;
    seen.add(adId);
    rows.push({
      adId,
      creativeId: creativeRaw === "" ? null : creativeRaw,
      partnershipHandle,
      name: nameRaw === "" ? null : nameRaw,
    });
  }
  return { rows, errors };
}

export type PasteAdsState = { ok: boolean; saved: number; errors: PasteError[]; message?: string };
export const INITIAL_PASTE_STATE: PasteAdsState = { ok: false, saved: 0, errors: [] };
