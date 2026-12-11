import { describe, expect, it } from "vitest";
import { checkConnection } from "./connection";
import type { StatusClient } from "./status/client";
import type { StatusResult } from "./status/types";

const fake = (r: StatusResult): StatusClient => ({ fetchStatuses: async () => r });

describe("checkConnection", () => {
  it("signed in with org name", async () => {
    expect(await checkConnection(fake({ ok: true, statuses: {}, orgName: "Acme" }))).toEqual({
      state: "signed_in",
      orgName: "Acme",
    });
  });
  it("falls back when org name missing", async () => {
    expect(await checkConnection(fake({ ok: true, statuses: {}, orgName: null }))).toEqual({
      state: "signed_in",
      orgName: "your organization",
    });
  });
  it("signed out", async () => {
    expect(await checkConnection(fake({ ok: false, reason: "unauthenticated" }))).toEqual({ state: "signed_out" });
  });
  it("offline", async () => {
    expect(await checkConnection(fake({ ok: false, reason: "network" }))).toEqual({ state: "offline" });
  });
});
