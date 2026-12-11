import { defaultMetaSelectors as cfg } from "@hourglass/schema";
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadFixture } from "../../test/load-fixture";
import { scanAdsManager } from "../dom/scan";
import { mountIsland, unmountAll } from "../mount";
import type { AdStatusEntry } from "../status/types";
import { installDuplicateGuard } from "./duplicate-guard";

const entry = (status: AdStatusEntry["status"]): AdStatusEntry => ({ status, endDate: "2026-01-01", adUrl: "/a" });
const statuses: Record<string, AdStatusEntry> = {
  "2001": entry("ok"),
  "2002": entry("expired"),
  "2003": entry("expiring"),
};

let spy: ReturnType<typeof vi.fn<() => void>>;
let button: HTMLElement;
let uninstall: () => void;

const boxOf = (row: Element) => row.querySelector("input") as HTMLInputElement;

function select(...ids: string[]) {
  for (const r of scanAdsManager(document, cfg)) boxOf(r.row).checked = ids.includes(r.adId);
}
const warning = () => document.querySelector("hg-root")?.shadowRoot;
const click = (label: string) =>
  act(() => {
    [...(warning()?.querySelectorAll("button") ?? [])].find((b) => b.textContent === label)?.click();
  });

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  unmountAll();
  loadFixture("ads-manager.html");
  spy = vi.fn<() => void>();
  button = document.querySelector(cfg.adsManager.duplicateTrigger) as HTMLElement;
  button.addEventListener("click", spy);
  uninstall = installDuplicateGuard({
    root: document,
    cfg,
    statusFor: (id) => statuses[id],
    selectedAdIds: () =>
      scanAdsManager(document, cfg)
        .filter((r) => boxOf(r.row).checked)
        .map((r) => r.adId),
    showWarning: mountIsland,
  });
});

afterEach(() => uninstall());

describe("duplicate guard", () => {
  it("passes ok rows through", () => {
    select("2001");
    button.click();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(warning()).toBeFalsy();
  });

  it("passes untracked rows through", () => {
    select("2004");
    button.click();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(warning()).toBeFalsy();
  });

  it("intercepts expired rows and shows the warning", () => {
    select("2001", "2002");
    act(() => button.click());
    expect(spy).not.toHaveBeenCalled();
    expect(warning()?.textContent).toContain("expired");
  });

  it("shows expiring text for expiring rows", () => {
    select("2003");
    act(() => button.click());
    expect(warning()?.textContent).toContain("expiring soon");
  });

  it("uses the worst status among selected rows", () => {
    select("2002", "2003");
    act(() => button.click());
    expect(warning()?.textContent).not.toContain("expiring soon");
  });

  it("Cancel leaves the handler uncalled", () => {
    select("2002");
    act(() => button.click());
    click("Cancel");
    expect(spy).not.toHaveBeenCalled();
    expect(warning()).toBeFalsy();
  });

  it("Duplicate anyway fires the handler once", () => {
    select("2002");
    act(() => button.click());
    click("Duplicate anyway");
    expect(spy).toHaveBeenCalledTimes(1);
    expect(warning()).toBeFalsy();
  });

  it("uninstall removes the listener", () => {
    uninstall();
    select("2002");
    button.click();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("adds a single capture listener", () => {
    uninstall();
    const add = vi.spyOn(document, "addEventListener");
    const u = installDuplicateGuard({
      root: document,
      cfg,
      statusFor: () => undefined,
      selectedAdIds: () => [],
      showWarning: mountIsland,
    });
    expect(add).toHaveBeenCalledTimes(1);
    expect(add.mock.calls[0]?.[2]).toBe(true);
    u();
    add.mockRestore();
  });
});
