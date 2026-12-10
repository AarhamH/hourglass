import { describe, expect, test } from "vitest";
import {
  daysUntil,
  parseIsoDate,
  getRightsStatus,
  STATUS_LABEL,
  dueAlert,
  planAlerts,
  type AlertKind,
} from "./index.ts";

const T = "2025-06-10";

describe("dates", () => {
  test("parse errors", () => {
    expect(() => parseIsoDate("2025-02-30")).toThrow();
    expect(() => parseIsoDate("nope")).toThrow();
    expect(() => parseIsoDate("2025-13-01")).toThrow();
  });
  test("daysUntil", () => {
    expect(daysUntil("2025-06-11", T)).toBe(1);
    expect(daysUntil("2025-06-09", T)).toBe(-1);
    expect(daysUntil("2024-03-01", "2024-02-28")).toBe(2);
    expect(daysUntil("2025-01-01", "2024-12-31")).toBe(1);
  });
});

describe("status", () => {
  const s = (endDate: string | null) => getRightsStatus({ endDate, today: T });
  test("boundaries", () => {
    expect(s(T)).toBe("expiring");
    expect(s("2025-06-24")).toBe("expiring");
    expect(s("2025-06-25")).toBe("ok");
    expect(s("2025-06-09")).toBe("expired");
    expect(s(null)).toBe("unknown");
    expect(STATUS_LABEL.unknown).toBe("No end date");
  });
});

describe("dueAlert", () => {
  const d = (endDate: string | null, alreadySent: AlertKind[] = [], today = T) =>
    dueAlert({ endDate, today, alreadySent });
  test("cases", () => {
    expect(d("2025-07-11")).toBeNull();
    expect(d("2025-07-10")).toBe("d30");
    expect(d("2025-07-09", ["d30"])).toBeNull();
    expect(d("2025-06-24")).toBe("d14");
    expect(d("2025-06-13")).toBe("d3");
    expect(d("2025-06-09")).toBe("expired");
    expect(d("2025-06-09", ["expired"])).toBeNull();
    expect(d("2025-06-20")).toBe("d14");
    expect(d("2025-06-20", ["d3"])).toBeNull();
    expect(d(null)).toBeNull();
  });
  test("month/year/leap", () => {
    expect(d("2025-01-30", [], "2024-12-31")).toBe("d30");
    expect(d("2025-02-01", [], "2024-12-31")).toBeNull();
    expect(d("2024-03-01", [], "2024-02-27")).toBe("d3");
    expect(d("2024-02-29", [], "2024-03-01")).toBe("expired");
  });
});

describe("planAlerts", () => {
  test("skips unconfirmed and null", () => {
    const r = planAlerts(
      [
        { id: "a", endDate: "2025-06-12", confirmed: true },
        { id: "b", endDate: "2025-06-12", confirmed: false },
        { id: "c", endDate: null, confirmed: true },
        { id: "d", endDate: "2025-06-12", confirmed: true },
      ],
      { d: ["d3"] },
      T,
    );
    expect(r).toEqual([{ termId: "a", kind: "d3" }]);
  });
});
