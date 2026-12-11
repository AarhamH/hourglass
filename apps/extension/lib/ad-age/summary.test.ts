import { describe, expect, it } from "vitest";
import { summarizeAdAge } from "./summary";

describe("summarizeAdAge", () => {
  it("sorts oldest first and counts creator ads over 90 days", () => {
    const s = summarizeAdAge(
      [
        { adId: "a", startIso: "2026-05-20", isPartnership: true },
        { adId: "b", startIso: "2026-01-01", isPartnership: false },
        { adId: "c", startIso: "2026-02-01", isPartnership: true },
        { adId: "d", startIso: "2026-03-03", isPartnership: true },
      ],
      "2026-06-01",
    );
    expect(s.sorted.map((r) => r.adId)).toEqual(["b", "c", "d", "a"]);
    expect(s.creatorOver90).toBe(2);
  });
  it("excludes exactly 90 days", () => {
    expect(
      summarizeAdAge([{ adId: "a", startIso: "2026-03-04", isPartnership: true }], "2026-06-01").creatorOver90,
    ).toBe(0);
  });
});
