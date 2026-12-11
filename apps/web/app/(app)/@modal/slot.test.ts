import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SLOT = new URL("./", import.meta.url);

describe("@modal slot", () => {
  // Regression: a `[...catchAll]` page here makes the (app) layout match every URL, so public pages
  // outside the group (like /login) rendered as 404. RouteDialog hides stale dialogs instead.
  it("has no catch-all route", () => {
    const entries = readdirSync(SLOT, { recursive: true, encoding: "utf8" });
    expect(entries.filter((e) => /\[\[?\.\.\./.test(e))).toEqual([]);
  });

  it("renders nothing by default", async () => {
    const { default: ModalDefault } = await import("./default");
    expect(ModalDefault()).toBeNull();
  });
});
