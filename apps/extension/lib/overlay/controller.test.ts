import { defaultMetaSelectors as cfg } from "@hourglass/schema";
import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadFixture } from "../../test/load-fixture";
import { mountIsland, unmountAll } from "../mount";
import type { Settings } from "../settings";
import { startStatusBadges } from "./controller";

const badgeCount = () =>
  [...document.querySelectorAll("hg-root")].filter((h) => h.shadowRoot?.querySelector(".hg-badge")).length;

function setup(initial: Settings) {
  loadFixture("ad-library.html");
  let listener: (s: Settings) => void = vi.fn();
  const getStatuses = vi.fn(async () => ({
    ok: true as const,
    stale: false,
    statuses: { "1001": { status: "ok" as const, endDate: null, adUrl: "/a" } },
  }));
  const controller = startStatusBadges({
    root: document,
    getSettings: async () => initial,
    onSettingsChanged: (cb) => {
      listener = cb;
      return vi.fn();
    },
    detectPage: () => "adLibrary",
    loadSelectors: async () => cfg,
    getStatuses,
    mount: mountIsland,
    unmountAll,
    watch: () => vi.fn(),
  });
  return { controller, getStatuses, emit: (s: Settings) => listener(s) };
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

describe("status badges controller", () => {
  it("mounts nothing when statusBadges is false", async () => {
    const { controller, getStatuses } = setup({ statusBadges: false, adAge: true });
    await act(async () => controller.start());
    expect(getStatuses).not.toHaveBeenCalled();
    expect(document.querySelectorAll("hg-root")).toHaveLength(0);
  });

  it("removes badges when disabled and restores them when re-enabled", async () => {
    const { controller, emit } = setup({ statusBadges: true, adAge: true });
    await act(async () => controller.start());
    expect(badgeCount()).toBe(1);
    await act(async () => emit({ statusBadges: false, adAge: true }));
    expect(document.querySelectorAll("hg-root")).toHaveLength(0);
    await act(async () => {
      emit({ statusBadges: true, adAge: true });
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(badgeCount()).toBe(1);
  });
});
