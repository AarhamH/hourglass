import { describe, expect, it } from "vitest";
import { daysRunning, parseStartedRunning } from "./parse";

describe("parseStartedRunning", () => {
  it("parses day-first and month-first formats", () => {
    expect(parseStartedRunning("Started running on 3 Jan 2026")).toBe("2026-01-03");
    expect(parseStartedRunning("Started running on Jan 3, 2026")).toBe("2026-01-03");
    expect(parseStartedRunning("3 March 2026")).toBe("2026-03-03");
  });
  it("returns null for junk and invalid dates", () => {
    expect(parseStartedRunning("hello")).toBeNull();
    expect(parseStartedRunning("Started running on 31 Foo 2026")).toBeNull();
    expect(parseStartedRunning("Started running on 30 Feb 2026")).toBeNull();
  });
  it("handles leap years", () => {
    expect(parseStartedRunning("29 Feb 2024")).toBe("2024-02-29");
    expect(parseStartedRunning("29 Feb 2026")).toBeNull();
  });
});

describe("daysRunning", () => {
  it("is inclusive of today", () => {
    expect(daysRunning("2026-01-03", "2026-01-03")).toBe(1);
    expect(daysRunning("2026-01-01", "2026-01-31")).toBe(31);
  });
  it("never goes negative", () => {
    expect(daysRunning("2026-02-01", "2026-01-01")).toBe(0);
  });
});
