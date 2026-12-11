import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { AdRightsStatus } from "@hourglass/core";
import { StatusBadge } from "./status-badge";
import { statusLabel } from "../lib/status-labels";

const all: AdRightsStatus[] = ["ok", "expiring", "expired", "expired_running", "unknown", "unlinked"];

afterEach(cleanup);

describe("StatusBadge", () => {
  it.each(all)("renders the label for %s", (status) => {
    render(<StatusBadge entry={{ status, endDate: null, adUrl: "https://x.test/a" }} />);
    expect(screen.getByRole("link").textContent).toBe(statusLabel(status).label);
  });

  it("renders date and safe link", () => {
    render(<StatusBadge entry={{ status: "expiring", endDate: "2026-01-02", adUrl: "https://x.test/a" }} />);
    const a = screen.getByRole("link");
    expect(a.textContent).toContain("2026-01-02");
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    expect(a.getAttribute("href")).toBe("https://x.test/a");
  });
});
