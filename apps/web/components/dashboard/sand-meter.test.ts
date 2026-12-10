import { describe, expect, it } from "vitest";
import { remainingShare } from "./sand-meter";

describe("remainingShare", () => {
  const today = new Date("2026-06-01T00:00:00Z");
  it("is null without both dates", () => {
    expect(remainingShare(null, "2026-12-01", today)).toBeNull();
    expect(remainingShare("2026-01-01", null, today)).toBeNull();
  });
  it("is the fraction of the term still ahead", () => {
    expect(remainingShare("2026-01-01", "2026-11-01", today)).toBeCloseTo(153 / 304, 2);
  });
  it("clamps to 0 after the end and 1 before the start", () => {
    expect(remainingShare("2025-01-01", "2025-06-01", today)).toBe(0);
    expect(remainingShare("2027-01-01", "2027-06-01", today)).toBe(1);
  });
});
