import { describe, expect, it } from "vitest";
import { renderDigestEmail, type DigestItem } from "./digest-email.tsx";

const item = (n: string, ads = 0): DigestItem => ({
  termId: `t-${n}`,
  assetId: `a-${n}`,
  assetName: `Asset ${n}`,
  creatorName: "Cat",
  endDate: "2026-12-20",
  activeAdCount: ads,
});

describe("renderDigestEmail", () => {
  it("counts items in the subject and renders all sections", async () => {
    const m = await renderDigestEmail({
      orgName: "Acme",
      expiredRunning: [item("1", 2)],
      expiringSoon: [item("2"), item("3")],
      expired: [item("4")],
      dashboardUrl: "https://app.test/dashboard",
    });
    expect(m.subject).toBe("Hourglass weekly: 4 need attention");
    expect(m.html).toContain("Expired and still running");
    expect(m.html).toContain("Expiring in the next 14 days");
    expect(m.html).toContain(">Expired<");
    expect(m.html).toContain("https://app.test/dashboard");
    expect(m.text).toContain("Asset 1");
  });

  it("omits empty sections", async () => {
    const m = await renderDigestEmail({
      orgName: "Acme",
      expiredRunning: [],
      expiringSoon: [item("2")],
      expired: [],
      dashboardUrl: "https://app.test/dashboard",
    });
    expect(m.subject).toBe("Hourglass weekly: 1 need attention");
    expect(m.html).not.toContain("Expired and still running");
  });
});
