import { describe, expect, test } from "vitest";
import { PLANS, canAddAssets, planAllows, planFromSubscription } from "./index.ts";

describe("plans", () => {
  test("limits at boundary", () => {
    expect(canAddAssets("free", 9, 1)).toBe(true);
    expect(canAddAssets("free", 10, 1)).toBe(false);
    expect(canAddAssets("starter", 45, 6)).toBe(false);
  });
  test("agency unlimited", () => {
    expect(PLANS.agency.assetLimit).toBeNull();
    expect(canAddAssets("agency", 1_000_000, 1000)).toBe(true);
  });
  test("features", () => {
    expect(planAllows("starter", "slack")).toBe(false);
    expect(planAllows("growth", "renewals")).toBe(true);
  });
  test("planFromSubscription", () => {
    expect(planFromSubscription(null)).toBe("free");
    expect(planFromSubscription({ plan: "growth", status: "canceled" })).toBe("free");
    expect(planFromSubscription({ plan: "enterprise", status: "active" })).toBe("free");
    expect(planFromSubscription({ plan: "growth", status: "trialing" })).toBe("growth");
    expect(planFromSubscription({ plan: "starter", status: "active" })).toBe("starter");
  });
});
