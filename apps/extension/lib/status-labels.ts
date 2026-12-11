import type { AdRightsStatus } from "@hourglass/core";

export type StatusTone = "green" | "amber" | "red" | "grey";

export function statusLabel(status: AdRightsStatus): { label: string; tone: StatusTone } {
  switch (status) {
    case "ok":
      return { label: "Rights OK", tone: "green" };
    case "expiring":
      return { label: "Expiring", tone: "amber" };
    case "expired":
      return { label: "Expired", tone: "red" };
    case "expired_running":
      return { label: "Expired, still running", tone: "red" };
    case "unknown":
      return { label: "No end date", tone: "grey" };
    case "unlinked":
      return { label: "Not linked", tone: "grey" };
  }
}
