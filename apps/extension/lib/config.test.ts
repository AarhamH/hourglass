import { describe, expect, it } from "vitest";
import { APP_URL, STATUS_PATH, appUrl } from "./config";

describe("config", () => {
  it("has no trailing slash on APP_URL", () => {
    expect(APP_URL.endsWith("/")).toBe(false);
  });

  it("joins paths without a double slash", () => {
    expect(appUrl("/x")).toBe(`${APP_URL}/x`);
    expect(appUrl("x")).toBe(`${APP_URL}/x`);
    expect(appUrl(STATUS_PATH)).not.toContain("//api");
  });
});
