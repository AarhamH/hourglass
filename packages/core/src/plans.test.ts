import { describe, expect, test } from "vitest";
import {
  FEATURE_KEYS,
  FEATURES,
  PLAN_ORDER,
  PLANS,
  canAddAssets,
  isPaidFeature,
  planAllows,
  planFromSubscription,
  plansWithFeature,
} from "./index.ts";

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

describe("feature registry", () => {
  test("a feature is on its minimum plan and every plan above it, and no plan below", () => {
    for (const feature of FEATURE_KEYS) {
      const min = PLAN_ORDER.indexOf(FEATURES[feature].minPlan);
      PLAN_ORDER.forEach((plan, i) => expect(planAllows(plan, feature)).toBe(i >= min));
    }
  });

  test("plansWithFeature lists the including plans, cheapest first", () => {
    expect(plansWithFeature("slack")).toEqual(["growth", "agency"]);
    expect(plansWithFeature("renewals")).toEqual(["growth", "agency"]);
  });

  test("current gating: Slack and renewals are paid", () => {
    expect(isPaidFeature("slack")).toBe(true);
    expect(isPaidFeature("renewals")).toBe(true);
  });

  test("FEATURE_KEYS lists every registered feature", () => {
    expect(FEATURE_KEYS).toEqual(Object.keys(FEATURES));
  });
});
