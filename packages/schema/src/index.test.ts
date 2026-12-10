import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { generateSource } from "../scripts/generate.ts";
import { rightsExtractionJsonSchema, rightsExtractionSchema } from "./index.ts";

type Extraction = { terms: Record<string, unknown>[] };

const load = (): Extraction =>
  JSON.parse(readFileSync(new URL("./fixtures/valid-extraction.json", import.meta.url), "utf8"));

function mutated(fn: (e: Extraction) => void): Extraction {
  const e = load();
  fn(e);
  return e;
}

describe("rightsExtractionSchema", () => {
  test("valid fixture parses", () => {
    expect(rightsExtractionSchema.safeParse(load()).success).toBe(true);
  });

  test.each([
    ["missing source_quote", (e: Extraction) => delete e.terms[0]!.source_quote],
    ["source_page 0", (e: Extraction) => (e.terms[0]!.source_page = 0)],
    ["unknown usage_type", (e: Extraction) => (e.terms[0]!.usage_type = "broadcast")],
    ["extra property", (e: Extraction) => (e.terms[0]!.extra = "x")],
    ["invalid end_date", (e: Extraction) => (e.terms[0]!.end_date = "2026-02-30")],
    ["empty terms", (e: Extraction) => (e.terms = [])],
  ])("rejects %s", (_name, fn) => {
    expect(rightsExtractionSchema.safeParse(mutated(fn)).success).toBe(false);
  });
});

test("generated file matches generator output", () => {
  const committed = readFileSync(new URL("./generated/rights-extraction.ts", import.meta.url), "utf8");
  expect(generateSource()).toBe(committed);
});

test("json schema is a plain JSON object", () => {
  expect(JSON.parse(JSON.stringify(rightsExtractionJsonSchema))).toEqual(rightsExtractionJsonSchema);
  expect(rightsExtractionJsonSchema.type).toBe("object");
});
