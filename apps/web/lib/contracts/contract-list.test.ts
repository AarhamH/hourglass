import { describe, expect, it } from "vitest";
import { buildContractList } from "./contract-list";

const contract = (id: string, extraction_status = "extracted", creator_id: string | null = "cr1") => ({
  id,
  file_name: `${id}.pdf`,
  extraction_status,
  created_at: "2026-12-01T10:00:00Z",
  creator_id,
});

describe("buildContractList", () => {
  const list = buildContractList({
    contracts: [contract("a"), contract("b", "pending", null), contract("c")],
    creators: [{ id: "cr1", name: "Maya" }],
    terms: [
      { contract_id: "a", confirmed_by: null },
      { contract_id: "a", confirmed_by: "u1" },
      { contract_id: "c", confirmed_by: "u1" },
    ],
  });

  it("keeps contract order and joins creator names", () => {
    expect(list.map((c) => [c.id, c.creatorName])).toEqual([
      ["a", "Maya"],
      ["b", null],
      ["c", "Maya"],
    ]);
  });

  it("counts terms and derives the review status", () => {
    expect(list[0]).toMatchObject({
      termCount: 2,
      unconfirmedCount: 1,
      review: { label: "1 of 2 to review", tone: "iris" },
    });
    expect(list[1]?.review).toEqual({ label: "Reading", tone: "warn" });
    expect(list[2]?.review).toEqual({ label: "All confirmed", tone: "go" });
  });

  it("treats a blank creator name as missing", () => {
    const [item] = buildContractList({ contracts: [contract("a")], creators: [{ id: "cr1", name: "" }], terms: [] });
    expect(item?.creatorName).toBeNull();
  });

  it("rejects an extraction status the database would not allow", () => {
    expect(() => buildContractList({ contracts: [contract("x", "weird")], creators: [], terms: [] })).toThrow(
      /extraction_status/,
    );
  });
});
