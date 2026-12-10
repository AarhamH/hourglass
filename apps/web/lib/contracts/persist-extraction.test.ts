import { describe, expect, it } from "vitest";
import type { RightsExtraction } from "@hourglass/schema";
import { persistExtraction, type ExtractionDb, type TermInsert } from "./persist-extraction";

function fake() {
  const state = {
    creators: [] as { id: string; orgId: string; name: string; handle: string | null }[],
    assets: [] as { id: string; name: string; creatorId: string }[],
    terms: [] as TermInsert[],
    contract: { creatorId: null as string | null, status: "pending" },
  };
  const db: ExtractionDb = {
    async upsertCreator(i) {
      const c = { id: `cr${state.creators.length + 1}`, ...i };
      state.creators.push(c);
      return { id: c.id };
    },
    async insertAssets(rows) {
      const out = rows.map((r, i) => ({
        id: `as${state.assets.length + i + 1}`,
        name: r.name,
        creatorId: r.creatorId,
      }));
      state.assets.push(...out);
      return out.map(({ id, name }) => ({ id, name }));
    },
    async insertTerms(rows) {
      state.terms.push(...rows);
    },
    async markContractExtracted(i) {
      state.contract = { creatorId: i.creatorId, status: "extracted" };
    },
  };
  return { db, state };
}

const term = (asset_name: string | null) => ({
  usage_type: "paid" as const,
  channels: ["meta"],
  start_date: "2026-01-01",
  end_date: "2026-06-01",
  exclusivity: false,
  exclusivity_scope: null,
  fee_basis: null,
  asset_name,
  source_quote: "q",
  source_page: 1,
});

const extraction: RightsExtraction = {
  creator: { name: "Jane", handle: "@jane" },
  assets: [{ name: "Video A" }, { name: "Video B" }],
  terms: [term("Video B"), term("Nope"), term(null)],
};

describe("persistExtraction", () => {
  it("creates creator, assets and unconfirmed terms and marks contract extracted", async () => {
    const { db, state } = fake();
    await persistExtraction(db, { orgId: "o1", contractId: "c1", extraction });
    expect(state.creators).toHaveLength(1);
    expect(state.creators[0]).toMatchObject({ orgId: "o1", name: "Jane", handle: "@jane" });
    expect(state.assets.map((a) => a.name)).toEqual(["Video A", "Video B"]);
    expect(state.terms).toHaveLength(3);
    expect(state.terms.every((t) => t.org_id === "o1" && t.contract_id === "c1")).toBe(true);
    expect(state.terms.every((t) => t.confirmed_by === null && t.confirmed_at === null)).toBe(true);
    expect(state.contract).toEqual({ creatorId: "cr1", status: "extracted" });
  });

  it("maps asset_name to asset_id, null when unmatched", async () => {
    const { db, state } = fake();
    await persistExtraction(db, { orgId: "o1", contractId: "c1", extraction });
    expect(state.terms.map((t) => t.asset_id)).toEqual(["as2", null, null]);
  });

  it("handles no assets and null handle", async () => {
    const { db, state } = fake();
    await persistExtraction(db, {
      orgId: "o1",
      contractId: "c1",
      extraction: { creator: { name: "X", handle: null }, assets: [], terms: [term("A")] },
    });
    expect(state.creators[0]!.handle).toBeNull();
    expect(state.terms[0]!.asset_id).toBeNull();
  });
});
