import { describe, expect, test } from "vitest";
import { formatUsd, renewalPriceCents } from "./index.ts";

describe("renewalPriceCents", () => {
  test("formula and rounding", () => {
    expect(renewalPriceCents({ baseCents: 100000, usagePercent: 25, months: 3 })).toBe(75000);
    expect(renewalPriceCents({ baseCents: 101, usagePercent: 50, months: 1 })).toBe(51);
    expect(renewalPriceCents({ baseCents: 0, usagePercent: 0, months: 1 })).toBe(0);
  });
  test("range errors", () => {
    expect(() => renewalPriceCents({ baseCents: -1, usagePercent: 10, months: 1 })).toThrow(RangeError);
    expect(() => renewalPriceCents({ baseCents: 1.5, usagePercent: 10, months: 1 })).toThrow(RangeError);
    expect(() => renewalPriceCents({ baseCents: 1, usagePercent: -1, months: 1 })).toThrow(RangeError);
    expect(() => renewalPriceCents({ baseCents: 1, usagePercent: 101, months: 1 })).toThrow(RangeError);
    expect(() => renewalPriceCents({ baseCents: 1, usagePercent: 10, months: 0 })).toThrow(RangeError);
    expect(() => renewalPriceCents({ baseCents: 1, usagePercent: 10, months: 1.5 })).toThrow(RangeError);
  });
  test("formatUsd", () => {
    expect(formatUsd(123450)).toBe("$1,234.50");
  });
});
