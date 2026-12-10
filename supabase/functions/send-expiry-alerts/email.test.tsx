import { describe, expect, it } from "vitest";
import { renderExpiryEmail } from "./email.tsx";

const base = {
  assetName: "Summer Reel",
  creatorName: "Cat",
  endDate: "2026-12-24",
  dashboardUrl: "https://app.test/dashboard",
};

describe("renderExpiryEmail", () => {
  it("renders an expiring alert", async () => {
    const m = await renderExpiryEmail({ ...base, kind: "d14", daysLeft: 14 });
    expect(m.subject).toBe("Usage rights for Summer Reel expire in 14 days");
    expect(m.html).toContain("Summer Reel");
    expect(m.html).toContain("2026-12-24");
    expect(m.html).toContain("Not legal advice");
    expect(m.text).toContain("Not legal advice");
  });

  it("renders an expired alert", async () => {
    const m = await renderExpiryEmail({ ...base, kind: "expired", daysLeft: 0 });
    expect(m.subject).toBe("Usage rights for Summer Reel have expired");
    expect(m.html).toContain("Summer Reel");
    expect(m.html).toContain("2026-12-24");
    expect(m.html).toContain("Not legal advice");
  });

  it("renders an expired-and-running alert", async () => {
    const m = await renderExpiryEmail({ ...base, kind: "expired_running", daysLeft: 0, adCount: 3 });
    expect(m.subject).toBe("Expired and still running: Summer Reel");
    expect(m.html).toContain("3 active ads");
    expect(m.text).toContain("Pause");
    expect(m.html).toContain("Not legal advice");
  });
});
