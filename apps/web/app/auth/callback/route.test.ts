import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const exchangeCodeForSession = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { exchangeCodeForSession } }),
}));

import { GET } from "./route";

const req = (qs: string) => new NextRequest(`http://localhost:3000/auth/callback${qs}`);

describe("auth callback", () => {
  beforeEach(() => exchangeCodeForSession.mockReset());

  it("redirects to next on success", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    const res = await GET(req("?code=abc&next=%2Fcontracts"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/contracts");
  });

  it("ignores unsafe next", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    const res = await GET(req("?code=abc&next=%2F%2Fevil.com"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("redirects to login on error", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: new Error("bad") });
    const res = await GET(req("?code=abc"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/login?error=1");
  });

  it("redirects to login without code", async () => {
    const res = await GET(req(""));
    expect(res.headers.get("location")).toBe("http://localhost:3000/login?error=1");
  });
});
