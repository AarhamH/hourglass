import { defaultMetaSelectors as cfg } from "@hourglass/schema";
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadFixture } from "../../test/load-fixture";
import type { GetStatusesResponse } from "../messages";
import { mountIsland, unmountAll } from "../mount";
import { earliestRightsEnd, installEndDateGuard } from "./end-date-guard";

const ok = (statuses: Record<string, { status: "ok" | "expiring" | "unlinked"; endDate: string | null }>) =>
  ({
    ok: true,
    stale: false,
    statuses: Object.fromEntries(Object.entries(statuses).map(([k, v]) => [k, { ...v, adUrl: "/a" }])),
  }) as GetStatusesResponse;

const noop = (): void => undefined;
let uninstall: () => void = noop;
let onChange: () => void = noop;
const banner = () => document.querySelector("hg-root")?.shadowRoot;
const endInput = () => document.querySelector<HTMLInputElement>('input[aria-label="End date"]');
const flush = () => act(() => Promise.resolve());

function install(ids: string[], response: GetStatusesResponse) {
  const getStatuses = vi.fn(async () => response);
  uninstall = installEndDateGuard({
    root: document,
    cfg,
    adIdsInView: () => ids,
    getStatuses,
    mount: mountIsland,
    watch: (_target, cb) => {
      onChange = cb;
      return noop;
    },
  });
  return getStatuses;
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  unmountAll();
  loadFixture("ads-manager-editor.html");
});
afterEach(() => uninstall());

describe("earliestRightsEnd", () => {
  it("takes the soonest end date of linked ads", () => {
    const res = ok({
      "1": { status: "ok", endDate: "2026-09-01" },
      "2": { status: "expiring", endDate: "2026-06-30" },
      "3": { status: "unlinked", endDate: "2026-01-01" },
    });
    expect(earliestRightsEnd(res, ["1", "2", "3"])).toBe("2026-06-30");
    expect(earliestRightsEnd({ ok: false, reason: "network" }, ["1"])).toBeNull();
  });
});

describe("installEndDateGuard", () => {
  it("offers to end the ad set when the rights do, and fills the field on click", async () => {
    const getStatuses = install(["2001"], ok({ "2001": { status: "expiring", endDate: "2026-06-30" } }));
    await flush();
    expect(getStatuses).toHaveBeenCalledWith(["2001"]);
    expect(banner()?.textContent).toContain("Creator rights for this ad end 30 Jun 2026.");
    await act(async () => {
      banner()?.querySelector("button")?.click();
    });
    expect(endInput()?.value).toBe("06/30/2026");
    expect(banner()?.textContent).toContain("Ends with the creator's rights on 30 Jun 2026.");
  });

  it("shows the done state when the end date already matches", async () => {
    const input = endInput();
    if (input) input.value = "06/30/2026";
    install(["2001"], ok({ "2001": { status: "ok", endDate: "2026-06-30" } }));
    await flush();
    expect(banner()?.textContent).toContain("Ends with the creator's rights");
  });

  it("stays quiet without rights data, without ads in view, or without the field", async () => {
    install(["2001"], ok({ "2001": { status: "unlinked", endDate: null } }));
    await flush();
    expect(banner()).toBeUndefined();
    uninstall();

    install([], ok({}));
    await flush();
    expect(banner()).toBeUndefined();
    uninstall();

    document.body.innerHTML = "";
    const getStatuses = install(["2001"], ok({ "2001": { status: "ok", endDate: "2026-06-30" } }));
    await flush();
    expect(getStatuses).not.toHaveBeenCalled();
  });

  it("removes the banner when the editor closes", async () => {
    install(["2001"], ok({ "2001": { status: "ok", endDate: "2026-06-30" } }));
    await flush();
    expect(banner()).toBeTruthy();
    document.querySelector(".end")?.remove();
    await act(async () => onChange());
    expect(document.querySelector("hg-root")).toBeNull();
  });
});
