import { describe, expect, it } from "vitest";
import { composeRenewalDraft, defaultNewStart, mailtoHref } from "./draft";

const base = {
  creatorName: "Jane",
  assetName: "Summer Reel",
  usageType: "paid",
  channels: ["instagram", "tiktok"],
  newStart: "2026-07-01",
  months: 3,
  baseCents: 100000,
  usagePercent: 50,
  orgName: "Acme",
};

describe("composeRenewalDraft", () => {
  it("prices base x usage x months", () => {
    const d = composeRenewalDraft(base);
    expect(d.priceCents).toBe(150000);
    expect(d.body).toContain("Price: $1,500.00");
    expect(d.body).toContain("Base $1,000.00 × 50% usage × 3 months");
    expect(d.body).toContain("Summer Reel");
    expect(d.body).toContain("3 months starting 2026-07-01");
    expect(d.subject).toContain("Summer Reel");
  });

  it("formats channels", () => {
    expect(composeRenewalDraft({ ...base, channels: [] }).body).toContain("Channels: all channels");
    expect(composeRenewalDraft({ ...base, channels: ["tiktok"] }).body).toContain("Channels: tiktok");
    expect(composeRenewalDraft({ ...base, channels: ["a", "b", "c"] }).body).toContain("Channels: a, b and c");
    expect(composeRenewalDraft(base).body).toContain("Channels: instagram and tiktok");
  });

  it("uses singular month", () => {
    expect(composeRenewalDraft({ ...base, months: 1 }).body).toContain("× 1 month");
  });

  it("throws RangeError on invalid input", () => {
    expect(() => composeRenewalDraft({ ...base, months: 0 })).toThrow(RangeError);
  });
});

describe("defaultNewStart", () => {
  it("is the day after a future end date", () => {
    expect(defaultNewStart("2026-12-31", "2026-06-01")).toBe("2027-01-01");
  });
  it("is today when the end date is past", () => {
    expect(defaultNewStart("2026-01-10", "2026-06-01")).toBe("2026-06-01");
  });
  it("is today with no end date", () => {
    expect(defaultNewStart(null, "2026-06-01")).toBe("2026-06-01");
  });
});

describe("mailtoHref", () => {
  it("encodes subject and body", () => {
    expect(mailtoHref("j@x.com", "A & B", "line1\nline2")).toBe(
      "mailto:j%40x.com?subject=A%20%26%20B&body=line1%0Aline2",
    );
  });
});
