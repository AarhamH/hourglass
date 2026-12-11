import type { AdRightsStatus } from "@hourglass/core";
import { z } from "zod";

export type AdStatusEntry = {
  status: AdRightsStatus;
  endDate: string | null;
  adUrl: string;
};

export type StatusMap = Record<string, AdStatusEntry>;

export const adStatusEntrySchema = z.object({
  status: z.enum(["ok", "unknown", "expiring", "expired", "expired_running", "unlinked"]),
  endDate: z.string().nullable(),
  adUrl: z.string(),
});

export const statusResponseSchema = z.object({
  orgName: z.string().nullable(),
  statuses: z.record(z.string(), adStatusEntrySchema),
});

export type StatusFailureReason = "unauthenticated" | "network";

export type StatusResult =
  { ok: true; statuses: StatusMap; orgName?: string | null } | { ok: false; reason: StatusFailureReason };
