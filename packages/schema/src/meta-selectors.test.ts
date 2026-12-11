import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { generateSource } from "../scripts/generate.ts";
import { defaultMetaSelectors, metaSelectorsSchema } from "./index.ts";

const clone = () =>
  structuredClone(defaultMetaSelectors) as { adsManager: Record<string, unknown> } & Record<string, unknown>;

describe("metaSelectorsSchema", () => {
  test("default config parses", () => {
    expect(metaSelectorsSchema.safeParse(defaultMetaSelectors).success).toBe(true);
  });

  test("every regex in the default compiles", () => {
    const c = defaultMetaSelectors;
    const patterns = [
      c.adLibrary.adId.pattern,
      c.adLibrary.startedRunning.pattern,
      c.adLibrary.partnership.pattern,
      c.adsManager.adId.pattern,
    ];
    for (const p of patterns) expect(() => new RegExp(p)).not.toThrow();
    expect(new RegExp(c.adLibrary.adId.pattern).exec("Library ID: 123")?.[1]).toBe("123");
  });

  test("rejects missing adsManager.row", () => {
    const c = clone();
    delete c.adsManager.row;
    expect(metaSelectorsSchema.safeParse(c).success).toBe(false);
  });

  test("rejects extra property", () => {
    const c = clone();
    c.adsManager.extra = "x";
    expect(metaSelectorsSchema.safeParse(c).success).toBe(false);
  });

  test("rejects wrong version", () => {
    expect(metaSelectorsSchema.safeParse({ ...clone(), version: 2 }).success).toBe(false);
  });

  test("rejects malformed extractors", () => {
    const a = clone() as { adLibrary: Record<string, unknown>; adsManager: Record<string, unknown> };
    a.adLibrary.adId = { selector: "x" };
    expect(metaSelectorsSchema.safeParse(a).success).toBe(false);
    const b = clone() as { adLibrary: Record<string, unknown>; adsManager: Record<string, unknown> };
    b.adsManager.adId = { selector: "x", pattern: "y", extra: 1 };
    expect(metaSelectorsSchema.safeParse(b).success).toBe(false);
    const c = clone() as { adLibrary: Record<string, unknown>; adsManager: Record<string, unknown> };
    c.adLibrary.startedRunning = "nope";
    expect(metaSelectorsSchema.safeParse(c).success).toBe(false);
  });

  test("generated file is up to date", () => {
    const file = readFileSync(new URL("./generated/meta-selectors.ts", import.meta.url), "utf8");
    expect(file).toBe(generateSource("meta-selectors"));
  });
});
