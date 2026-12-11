import { describe, expect, it } from "vitest";
import { featurePlanNames, joinPlanNames } from "./paid-features";

describe("joinPlanNames", () => {
  it("joins names in plain English", () => {
    expect(joinPlanNames([])).toBe("");
    expect(joinPlanNames(["Growth"])).toBe("Growth");
    expect(joinPlanNames(["Growth", "Agency"])).toBe("Growth and Agency");
    expect(joinPlanNames(["Starter", "Growth", "Agency"])).toBe("Starter, Growth and Agency");
  });
});

describe("featurePlanNames", () => {
  it("names the plans that include a feature, from the core registry", () => {
    expect(featurePlanNames("renewals")).toBe("Growth and Agency");
    expect(featurePlanNames("slack")).toBe("Growth and Agency");
  });
});
