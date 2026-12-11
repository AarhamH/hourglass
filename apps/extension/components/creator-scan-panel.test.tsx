import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CreatorScanResult } from "../lib/creator-scan/client";
import { CreatorScanPanel } from "./creator-scan-panel";

const summary = { total: 12, claimable: 3, no_rights: 1, expiring: 2, covered: 5, not_creator: 1 };

function setup(result: CreatorScanResult) {
  const onScan = vi.fn(async () => result);
  render(<CreatorScanPanel onScan={onScan} signInUrl="http://app.test/login" />);
  fireEvent.click(screen.getByText("See what creators see"));
  return onScan;
}

afterEach(cleanup);

describe("CreatorScanPanel", () => {
  it("shows how many ads a creator could act on and links to the report", async () => {
    const onScan = setup({ ok: true, reportUrl: "http://app.test/scans/s1", summary });
    expect(onScan).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("4")).toBeTruthy();
    expect(screen.getByText(/3 live after rights ended, 1 with no rights on file/)).toBeTruthy();
    expect(screen.getByText("Open evidence report").getAttribute("href")).toBe("http://app.test/scans/s1");
  });

  it("reassures when nothing is at risk", async () => {
    setup({ ok: true, reportUrl: "http://app.test/scans/s1", summary: { ...summary, claimable: 0, no_rights: 0 } });
    expect(await screen.findByText(/You're covered/)).toBeTruthy();
  });

  it("asks the user to sign in when the session is missing", async () => {
    setup({ ok: false, reason: "unauthenticated" });
    expect((await screen.findByText("Sign in to Hourglass")).getAttribute("href")).toBe("http://app.test/login");
    expect(screen.getByText("See what creators see")).toBeTruthy();
  });
});
