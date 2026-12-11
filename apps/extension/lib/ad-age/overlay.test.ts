import { act } from "@testing-library/react";
import { defaultMetaSelectors } from "@hourglass/schema";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadFixture } from "../../test/load-fixture";
import { mountIsland } from "../mount";
import { createAdAgeOverlay } from "./overlay";

const text = (): string =>
  Array.from(document.querySelectorAll("hg-root"))
    .map((h) => h.shadowRoot?.textContent ?? "")
    .join("|");

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("createAdAgeOverlay", () => {
  it("mounts chips on dated cards and one panel with the CTA", async () => {
    loadFixture("ad-library.html");
    let o: ReturnType<typeof createAdAgeOverlay> | undefined;
    await act(async () => {
      o = createAdAgeOverlay({ root: document, cfg: defaultMetaSelectors, mount: mountIsland, today: "2026-06-01" });
    });
    const t = text();
    expect(t.match(/Running \d+ days/g)).toHaveLength(4);
    expect(t.match(/Creator(?!\s*ad)/g)?.length).toBeGreaterThanOrEqual(2);
    expect(t).toContain("2 creator ads running more than 90 days");
    expect(document.querySelectorAll(".hg-panel, hg-root").length).toBeGreaterThan(0);
    expect(fetch).not.toHaveBeenCalled();
    await act(async () => o?.refresh());
    expect(text().match(/Sort by age/g)).toHaveLength(1);
    await act(async () => o?.destroy());
    expect(document.querySelectorAll("hg-root")).toHaveLength(0);
  });

  it("skips cards without a parseable date", async () => {
    loadFixture("ad-library.html");
    const first = document.querySelector('[role="article"]');
    if (first) first.innerHTML = "<span>Library ID: 1001</span>";
    await act(async () => {
      createAdAgeOverlay({ root: document, cfg: defaultMetaSelectors, mount: mountIsland, today: "2026-06-01" });
    });
    expect(text().match(/Running \d+ days/g)).toHaveLength(3);
  });
});
