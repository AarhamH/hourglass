import { describe, expect, it, vi } from "vitest";
import { createHttpStatusClient } from "./client";

const entry = { status: "ok", endDate: null, adUrl: "http://x/ads/1" };
const ids = (n: number): string[] => Array.from({ length: n }, (_, i) => String(i + 1));

function okFetch(): ReturnType<typeof vi.fn> {
  return vi.fn(async (_url: unknown, init?: RequestInit) => {
    const { adIds } = JSON.parse(init?.body as string) as { adIds: string[] };
    return Response.json({ orgName: null, statuses: { [adIds[0] ?? ""]: entry } });
  });
}

describe("createHttpStatusClient", () => {
  it("splits 250 ids into 2 batches with credentials", async () => {
    const f = okFetch();
    const res = await createHttpStatusClient(f as unknown as typeof fetch).fetchStatuses(ids(250));
    expect(f).toHaveBeenCalledTimes(2);
    expect(f.mock.calls[0]?.[1]).toMatchObject({ credentials: "include", method: "POST" });
    expect(res).toEqual({ ok: true, statuses: { "1": entry, "201": entry } });
  });

  it("maps 401 to unauthenticated", async () => {
    const f = vi.fn(async () => Response.json({ error: "unauthenticated" }, { status: 401 }));
    const res = await createHttpStatusClient(f).fetchStatuses(["1"]);
    expect(res).toEqual({ ok: false, reason: "unauthenticated" });
  });

  it("maps network and parse failures to network", async () => {
    const boom = vi.fn(async () => {
      throw new Error("down");
    });
    const down = await createHttpStatusClient(boom).fetchStatuses(["1"]);
    expect(down).toEqual({ ok: false, reason: "network" });
    const bad = vi.fn(async () => Response.json({ nope: 1 }));
    const parsed = await createHttpStatusClient(bad).fetchStatuses(["1"]);
    expect(parsed).toEqual({ ok: false, reason: "network" });
  });
});
