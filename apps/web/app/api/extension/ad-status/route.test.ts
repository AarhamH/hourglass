import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentOrg = vi.fn();
const loadExtensionStatuses = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));
vi.mock("@/lib/auth/current-org", () => ({ getCurrentOrg: (...a: unknown[]) => getCurrentOrg(...a) }));
vi.mock("@/lib/data/extension-status", () => ({
  loadExtensionStatuses: (...a: unknown[]) => loadExtensionStatuses(...a),
}));

import { POST } from "./route";

const req = (body: unknown) =>
  new Request("http://x/api/extension/ad-status", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

beforeEach(() => {
  getCurrentOrg.mockReset();
  loadExtensionStatuses.mockReset();
  getCurrentOrg.mockResolvedValue({ userId: "u", orgId: "o", orgName: "Acme", email: "a@b.c" });
});

describe("POST /api/extension/ad-status", () => {
  it("returns 401 when signed out", async () => {
    getCurrentOrg.mockRejectedValue(new Error("Not authenticated"));
    const res = await POST(req({ adIds: ["1"] }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "unauthenticated" });
  });

  it("returns 400 for bad JSON, bad schema and 201 ids", async () => {
    expect((await POST(req("{nope"))).status).toBe(400);
    expect((await POST(req({ adIds: ["abc"] }))).status).toBe(400);
    const adIds = Array.from({ length: 201 }, (_, i) => String(i));
    const res = await POST(req({ adIds }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_request" });
  });

  it("returns statuses with no-store", async () => {
    const statuses = { "1": { status: "ok", endDate: null, adUrl: "u" } };
    loadExtensionStatuses.mockResolvedValue(statuses);
    const res = await POST(req({ adIds: ["1", "1"] }));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({ orgName: "Acme", statuses });
    expect(loadExtensionStatuses.mock.calls[0]?.[1]).toEqual(["1"]);
  });
});
