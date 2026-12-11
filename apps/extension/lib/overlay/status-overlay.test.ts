import { defaultMetaSelectors as cfg } from "@hourglass/schema";
import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadFixture } from "../../test/load-fixture";
import type { GetStatusesResponse } from "../messages";
import { mountIsland } from "../mount";
import { createStatusOverlay } from "./status-overlay";

const entry = (adUrl: string) => ({ status: "ok" as const, endDate: null, adUrl });

function setup(page: "adLibrary" | "adsManager", fixture: string, res: GetStatusesResponse) {
  const root = loadFixture(fixture);
  const getStatuses = vi.fn(async (_ids: string[]) => res);
  const overlay = createStatusOverlay({ root, cfg, page, getStatuses, mount: mountIsland });
  return { root, getStatuses, overlay };
}

const badgeCount = () =>
  [...document.querySelectorAll("hg-root")].filter((h) => h.shadowRoot?.querySelector(".hg-badge")).length;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

describe("status overlay", () => {
  it("makes one call and badges tracked ads only (library)", async () => {
    const { getStatuses, overlay } = setup("adLibrary", "ad-library.html", {
      ok: true,
      stale: false,
      statuses: { "1001": entry("/a"), "1003": entry("/c") },
    });
    await act(async () => overlay.refresh());
    expect(getStatuses).toHaveBeenCalledTimes(1);
    expect(getStatuses).toHaveBeenCalledWith(["1001", "1002", "1003", "1004"]);
    expect(badgeCount()).toBe(2);
    expect(overlay.statusFor("1001")?.adUrl).toBe("/a");
    expect(overlay.statusFor("1002")).toBeUndefined();
  });

  it("does not duplicate badges and handles appended rows (manager)", async () => {
    const statuses = { "2001": entry("/1"), "2005": entry("/5") };
    const { root, getStatuses, overlay } = setup("adsManager", "ads-manager.html", {
      ok: true,
      stale: false,
      statuses,
    });
    await act(async () => overlay.refresh());
    expect(badgeCount()).toBe(1);
    root
      .querySelector('[role="table"]')
      ?.insertAdjacentHTML(
        "beforeend",
        '<div role="row"><a href="/adsmanager/manage/ads?selected_ad_ids=2005">Ad E</a></div>',
      );
    await act(async () => overlay.refresh());
    await act(async () => overlay.refresh());
    expect(getStatuses).toHaveBeenCalledTimes(3);
    expect(getStatuses.mock.calls[1]?.[0]).toContain("2005");
    expect(badgeCount()).toBe(2);
  });

  it("mounts nothing and stops when unauthenticated", async () => {
    const { getStatuses, overlay } = setup("adLibrary", "ad-library.html", { ok: false, reason: "unauthenticated" });
    await act(async () => overlay.refresh());
    await act(async () => overlay.refresh());
    expect(getStatuses).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll("hg-root")).toHaveLength(0);
    overlay.reset();
    await act(async () => overlay.refresh());
    expect(getStatuses).toHaveBeenCalledTimes(2);
  });
});
