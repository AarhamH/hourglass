import { beforeEach, describe, expect, it, vi } from "vitest";

const signInWithOtp = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signInWithOtp } }),
}));

import { login } from "./actions";

function form(email: string, next?: string) {
  const f = new FormData();
  f.set("email", email);
  if (next) f.set("next", next);
  return f;
}

describe("login action", () => {
  beforeEach(() => {
    signInWithOtp.mockReset();
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  });

  it("rejects invalid email without calling Supabase", async () => {
    const res = await login({ ok: false }, form("nope"));
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
    expect(signInWithOtp).not.toHaveBeenCalled();
  });

  it("sends a magic link with a safe next", async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    const res = await login({ ok: false }, form("a@b.com", "//evil.com"));
    expect(res.ok).toBe(true);
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "a@b.com",
      options: { emailRedirectTo: "http://localhost:3000/auth/callback?next=%2Fdashboard" },
    });
  });
});
