import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { extractContractJob, hashAssetJob, snapshotAuditJob } from "./index.ts";

const load = (name: string, kind: "valid" | "invalid"): unknown =>
  JSON.parse(readFileSync(new URL(`./fixtures/jobs/${name}.${kind}.json`, import.meta.url), "utf8"));

const jobs = [
  ["extract-contract", extractContractJob],
  ["hash-asset", hashAssetJob],
  ["snapshot-audit", snapshotAuditJob],
] as const;

describe.each(jobs)("%s", (name, schema) => {
  test("valid fixture parses", () => {
    expect(schema.safeParse(load(name, "valid")).success).toBe(true);
  });
  test("invalid fixture is rejected", () => {
    expect(schema.safeParse(load(name, "invalid")).success).toBe(false);
  });
  test("rejects extra properties", () => {
    expect(schema.safeParse({ ...(load(name, "valid") as object), extra: 1 }).success).toBe(false);
  });
});

test("snapshot-audit rejects a non-uuid requested_by", () => {
  expect(
    snapshotAuditJob.safeParse({ org_id: "22222222-2222-4222-8222-222222222222", requested_by: "x" }).success,
  ).toBe(false);
});
