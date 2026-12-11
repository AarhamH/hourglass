import { z } from "zod";
import { CREATOR_SCAN_PATH, appUrl } from "../config";
import type { CreatorScanPayload } from "./collect";

const countsSchema = z.object({
  total: z.number(),
  claimable: z.number(),
  no_rights: z.number(),
  expiring: z.number(),
  covered: z.number(),
  not_creator: z.number(),
});

const responseSchema = z.object({ scanId: z.string(), reportUrl: z.url(), summary: countsSchema });

export type CreatorScanSummary = z.infer<typeof countsSchema>;

export type CreatorScanResult =
  { ok: true; reportUrl: string; summary: CreatorScanSummary } | { ok: false; reason: "unauthenticated" | "network" };

/** Sends the scanned page to Hourglass with the user's session cookie and returns the saved report's link. */
export async function postCreatorScan(
  payload: CreatorScanPayload,
  fetchImpl: typeof fetch = fetch,
): Promise<CreatorScanResult> {
  try {
    const res = await fetchImpl(appUrl(CREATOR_SCAN_PATH), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.status === 401) return { ok: false, reason: "unauthenticated" };
    if (!res.ok) return { ok: false, reason: "network" };
    const parsed = responseSchema.safeParse(await res.json());
    if (!parsed.success) return { ok: false, reason: "network" };
    return { ok: true, reportUrl: parsed.data.reportUrl, summary: parsed.data.summary };
  } catch {
    return { ok: false, reason: "network" };
  }
}
