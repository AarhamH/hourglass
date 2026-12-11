import { describe, expect, it } from "vitest";
import { centsToInput, parseFees, parsePercent, parseUsdToCents } from "./fees";

describe("parseUsdToCents", () => {
  it("accepts dollar formats", () => {
    expect(parseUsdToCents("1500")).toBe(150_000);
    expect(parseUsdToCents("$1,500.5")).toBe(150_050);
    expect(parseUsdToCents(" 0 ")).toBe(0);
  });
  it("rejects blanks, negatives, junk and huge amounts", () => {
    for (const bad of ["", "-5", "abc", "1.234", "1e5", "2000000"]) expect(parseUsdToCents(bad)).toBeNull();
  });
});

describe("parsePercent", () => {
  it("accepts 0–100 with an optional percent sign", () => {
    expect(parsePercent("30%")).toBe(30);
    expect(parsePercent("12.5")).toBe(12.5);
  });
  it("rejects out-of-range or junk", () => {
    for (const bad of ["", "101", "-1", "x"]) expect(parsePercent(bad)).toBeNull();
  });
});

describe("parseFees", () => {
  it("returns both values or the first error", () => {
    expect(parseFees("1500", "30")).toEqual({ ok: true, value: { baseFeeCents: 150_000, monthlyRatePercent: 30 } });
    expect(parseFees("", "30")).toMatchObject({ ok: false, error: expect.stringContaining("base fee") });
    expect(parseFees("1500", "200")).toMatchObject({ ok: false, error: expect.stringContaining("monthly rate") });
  });
});

describe("centsToInput", () => {
  it("drops zero cents", () => {
    expect(centsToInput(150_000)).toBe("1500");
    expect(centsToInput(12_345)).toBe("123.45");
  });
});
