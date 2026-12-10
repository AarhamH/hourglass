import { describe, expect, it } from "vitest";
import { formatDate, formatDaysLeft } from "./format";

describe("formatDaysLeft", () => {
  it("words past, present and future", () => {
    expect(formatDaysLeft(12)).toBe("12d");
    expect(formatDaysLeft(0)).toBe("Today");
    expect(formatDaysLeft(-163)).toBe("163d ago");
    expect(formatDaysLeft(null)).toBe("–");
  });
});

describe("formatDate", () => {
  it("formats ISO dates without time-zone drift", () => {
    expect(formatDate("2026-12-22")).toBe("22 Dec 2026");
    expect(formatDate("2026-01-01T00:00:00Z")).toBe("1 Jan 2026");
  });
  it("passes through missing or unexpected input", () => {
    expect(formatDate(null)).toBe("–");
    expect(formatDate("soon")).toBe("soon");
  });
});
