import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { fakeBrowser } from "wxt/testing";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "./app";

beforeEach(() => {
  fakeBrowser.reset();
  vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("signed-out user can enable Ad Age and it persists", async () => {
  await fakeBrowser.storage.local.set({ "hg:settings": { statusBadges: true, adAge: false } });
  render(<App />);
  await screen.findByText("Sign in to Hourglass");
  fireEvent.click(screen.getByLabelText("Ad Age (free)"));
  await waitFor(async () => {
    const s = await fakeBrowser.storage.local.get("hg:settings");
    expect(s["hg:settings"]).toEqual({ statusBadges: true, adAge: true });
  });
});
