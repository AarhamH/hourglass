import { describe, expect, it } from "vitest";
import { confirmTerm, type AuditEntry, type ConfirmDb, type TermRow } from "./confirm-terms";

const base: TermRow = {
  id: "11111111-1111-4111-8111-111111111111",
  org_id: "org1",
  contract_id: "c1",
  asset_id: null,
  usage_type: "organic",
  channels: ["instagram"],
  start_date: "2026-01-01",
  end_date: "2026-06-01",
  exclusivity: false,
  exclusivity_scope: null,
  fee_basis: null,
  source_quote: "quote",
  source_page: 2,
  confirmed_by: null,
  confirmed_at: null,
};

function fake() {
  const state = { row: { ...base }, audits: [] as AuditEntry[], updates: 0 };
  const db: ConfirmDb = {
    async getTerm() {
      return { ...state.row };
    },
    async updateTerm(_o, _t, patch) {
      state.updates++;
      state.row = { ...state.row, ...patch };
    },
    async insertAudit(e) {
      state.audits.push(e);
    },
  };
  return { db, state };
}

const unchanged = {
  usage_type: base.usage_type,
  channels: base.channels,
  start_date: base.start_date,
  end_date: base.end_date,
  exclusivity: false,
  exclusivity_scope: null,
  fee_basis: null,
  asset_id: null,
};
const now = new Date("2026-12-10T00:00:00Z");
const args = { orgId: "org1", userId: "u1", termId: base.id, now };

describe("confirmTerm", () => {
  it("sets confirmed_by and confirmed_at", async () => {
    const { db, state } = fake();
    await confirmTerm(db, { ...args, edits: unchanged });
    expect(state.row.confirmed_by).toBe("u1");
    expect(state.row.confirmed_at).toBe(now.toISOString());
  });

  it("writes one audit row with before and after", async () => {
    const { db, state } = fake();
    await confirmTerm(db, { ...args, edits: { ...unchanged, usage_type: "paid" } });
    expect(state.audits).toHaveLength(1);
    const a = state.audits[0]!;
    expect(a).toMatchObject({
      action: "rights_term.confirmed",
      entity_type: "rights_term",
      entity_id: base.id,
      actor_id: "u1",
    });
    expect(a.before.usage_type).toBe("organic");
    expect(a.before.confirmed_by).toBeNull();
    expect(a.after.usage_type).toBe("paid");
    expect(a.after.confirmed_by).toBe("u1");
  });

  it("rejects end before start without writing", async () => {
    const { db, state } = fake();
    await expect(
      confirmTerm(db, { ...args, edits: { ...unchanged, start_date: "2026-05-01", end_date: "2026-04-01" } }),
    ).rejects.toThrow();
    expect(state.updates).toBe(0);
    expect(state.audits).toHaveLength(0);
  });

  it("rejects unknown usage types without writing", async () => {
    const { db, state } = fake();
    await expect(confirmTerm(db, { ...args, edits: { ...unchanged, usage_type: "bogus" } })).rejects.toThrow();
    expect(state.updates).toBe(0);
    expect(state.audits).toHaveLength(0);
  });

  it("stores edited values", async () => {
    const { db, state } = fake();
    await confirmTerm(db, {
      ...args,
      edits: {
        ...unchanged,
        channels: ["tiktok", "youtube"],
        exclusivity: true,
        exclusivity_scope: "beauty",
        fee_basis: "flat",
      },
    });
    expect(state.row).toMatchObject({
      channels: ["tiktok", "youtube"],
      exclusivity: true,
      exclusivity_scope: "beauty",
      fee_basis: "flat",
    });
  });
});
