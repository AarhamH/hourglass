import { describe, expect, it } from "vitest";
import type { AdRightsStatus } from "@hourglass/core";
import { statusLabel } from "./status-labels";

describe("statusLabel", () => {
  const cases: [AdRightsStatus, string, string][] = [
    ["ok", "Rights OK", "green"],
    ["expiring", "Expiring", "amber"],
    ["expired", "Expired", "red"],
    ["expired_running", "Expired, still running", "red"],
    ["unknown", "No end date", "grey"],
    ["unlinked", "Not linked", "grey"],
  ];
  it.each(cases)("%s", (status, label, tone) => {
    expect(statusLabel(status)).toEqual({ label, tone });
  });
});
