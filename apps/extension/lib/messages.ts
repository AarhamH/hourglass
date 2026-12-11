import type { MetaSelectors } from "@hourglass/schema";
import type { CreatorScanPayload } from "./creator-scan/collect";
import type { CreatorScanResult } from "./creator-scan/client";
import type { StatusFailureReason, StatusMap } from "./status/types";

export type GetStatusesMessage = { type: "hg:get-statuses"; adIds: string[] };
export type GetSelectorsMessage = { type: "hg:get-selectors" };
export type CreatorScanMessage = { type: "hg:creator-scan"; payload: CreatorScanPayload };
export type HourglassMessage = GetStatusesMessage | GetSelectorsMessage | CreatorScanMessage;

export type GetStatusesResponse =
  { ok: true; statuses: StatusMap; stale: boolean } | { ok: false; reason: StatusFailureReason };

export function isGetStatusesMessage(msg: unknown): msg is GetStatusesMessage {
  return (
    typeof msg === "object" &&
    msg !== null &&
    "type" in msg &&
    msg.type === "hg:get-statuses" &&
    "adIds" in msg &&
    Array.isArray(msg.adIds) &&
    msg.adIds.every((id: unknown) => typeof id === "string")
  );
}

export function isGetSelectorsMessage(msg: unknown): msg is GetSelectorsMessage {
  return typeof msg === "object" && msg !== null && "type" in msg && msg.type === "hg:get-selectors";
}

export function sendGetStatuses(adIds: string[]): Promise<GetStatusesResponse> {
  const message: GetStatusesMessage = { type: "hg:get-statuses", adIds };
  return browser.runtime.sendMessage(message);
}

export function sendGetSelectors(): Promise<MetaSelectors> {
  const message: GetSelectorsMessage = { type: "hg:get-selectors" };
  return browser.runtime.sendMessage(message);
}

export function isCreatorScanMessage(msg: unknown): msg is CreatorScanMessage {
  return (
    typeof msg === "object" &&
    msg !== null &&
    "type" in msg &&
    msg.type === "hg:creator-scan" &&
    "payload" in msg &&
    typeof msg.payload === "object" &&
    msg.payload !== null
  );
}

/** Runs the scan from the background worker, which can send the Hourglass session cookie. */
export function sendCreatorScan(payload: CreatorScanPayload): Promise<CreatorScanResult> {
  const message: CreatorScanMessage = { type: "hg:creator-scan", payload };
  return browser.runtime.sendMessage(message);
}
