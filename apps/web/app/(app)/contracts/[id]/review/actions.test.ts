import { beforeEach, describe, expect, it, vi } from "vitest";

const confirmTerm = vi.fn();
const revalidatePath = vi.fn();
const listUnconfirmedTerms = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));
vi.mock("@/lib/session", () => ({
  getSession: async () => ({ supabase: {}, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" }),
}));
vi.mock("@/lib/data/contracts", () => ({ listUnconfirmedTerms: (...a: unknown[]) => listUnconfirmedTerms(...a) }));
vi.mock("@/lib/contracts/confirm-terms", () => ({
  confirmTerm: (...a: unknown[]) => confirmTerm(...a),
  supabaseConfirmDb: () => ({}),
}));

import { confirmAllUnchangedAction, confirmTermAction } from "./actions";

describe("review actions", () => {
  beforeEach(() => {
    confirmTerm.mockReset().mockResolvedValue(undefined);
    revalidatePath.mockReset();
    listUnconfirmedTerms.mockReset();
  });

  it("confirms one term with the parsed edits", async () => {
    const f = new FormData();
    f.set("term_id", "t1");
    f.set("contract_id", "c1");
    f.set("usage_type", "paid");
    f.set("channels", "meta, tiktok");
    await confirmTermAction(f);
    expect(confirmTerm).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        orgId: "o1",
        userId: "u1",
        termId: "t1",
        edits: expect.objectContaining({ channels: ["meta", "tiktok"], exclusivity: false }),
      }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/contracts/c1/review");
  });

  it("confirms every unconfirmed term unchanged", async () => {
    listUnconfirmedTerms.mockResolvedValue([
      { id: "t1", usage_type: "paid" },
      { id: "t2", usage_type: "organic" },
    ]);
    const f = new FormData();
    f.set("contract_id", "c1");
    await confirmAllUnchangedAction(f);
    expect(confirmTerm.mock.calls.map((c) => [c[1].termId, c[1].edits])).toEqual([
      ["t1", { usage_type: "paid" }],
      ["t2", { usage_type: "organic" }],
    ]);
    expect(revalidatePath).toHaveBeenCalledWith("/contracts/c1/review");
  });
});
