import { describe, expect, it } from "vitest";
import { reviewStatus } from "./review-status";

describe("reviewStatus", () => {
  it("reports extraction problems first", () => {
    expect(reviewStatus("failed", 0, 0).tone).toBe("stop");
    expect(reviewStatus("pending", 0, 0).label).toBe("Reading");
  });
  it("counts terms still waiting for a person", () => {
    expect(reviewStatus("extracted", 3, 2)).toEqual({ label: "2 of 3 to review", tone: "iris" });
  });
  it("is done when every term is confirmed", () => {
    expect(reviewStatus("extracted", 2, 0)).toEqual({ label: "All confirmed", tone: "go" });
  });
  it("flags contracts with no terms", () => {
    expect(reviewStatus("extracted", 0, 0).tone).toBe("muted");
  });
});
