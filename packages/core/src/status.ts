import { daysUntil } from "./dates.ts";

export type RightsStatus = "ok" | "expiring" | "expired" | "unknown";

export const EXPIRING_WINDOW_DAYS = 14;

export const STATUS_LABEL: Record<RightsStatus, string> = {
  ok: "OK",
  expiring: "Expiring",
  expired: "Expired",
  unknown: "No end date",
};

export function getRightsStatus({
  endDate,
  today,
}: {
  endDate: string | null;
  today: string;
}): RightsStatus {
  if (endDate === null) return "unknown";
  const days = daysUntil(endDate, today);
  if (days < 0) return "expired";
  if (days <= EXPIRING_WINDOW_DAYS) return "expiring";
  return "ok";
}
