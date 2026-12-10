import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const updateSession = vi.fn();
vi.mock("@/lib/supabase/proxy", () => ({ updateSession: (r: NextRequest) => updateSession(r) }));

import { config, proxy } from "./proxy";

const req = (path: string) => new NextRequest(`http://localhost:3000${path}`);

describe("proxy", () => {
  beforeEach(() => updateSession.mockReset());

  it("redirects signed-out visitors to login, keeping the path they wanted", async () => {
    updateSession.mockResolvedValue({ response: NextResponse.next(), user: null });
    const res = await proxy(req("/contracts/abc/review?x=1"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/login?next=%2Fcontracts%2Fabc%2Freview%3Fx%3D1");
  });

  it("protects /ads", async () => {
    updateSession.mockResolvedValue({ response: NextResponse.next(), user: null });
    const res = await proxy(req("/ads"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/login?next=%2Fads");
  });

  it("protects /settings", async () => {
    updateSession.mockResolvedValue({ response: NextResponse.next(), user: null });
    const res = await proxy(req("/settings"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/login?next=%2Fsettings");
  });

  it("protects /renewals", async () => {
    updateSession.mockResolvedValue({ response: NextResponse.next(), user: null });
    const res = await proxy(req("/renewals/t1"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/login?next=%2Frenewals%2Ft1");
  });

  it("passes signed-in requests through with the refreshed session response", async () => {
    const response = NextResponse.next();
    updateSession.mockResolvedValue({ response, user: { id: "u1" } });
    expect(await proxy(req("/dashboard"))).toBe(response);
  });

  it("only guards the signed-in app routes", () => {
    expect(config.matcher).toEqual([
      "/dashboard/:path*",
      "/contracts/:path*",
      "/ads/:path*",
      "/settings/:path*",
      "/renewals/:path*",
    ]);
  });
});
