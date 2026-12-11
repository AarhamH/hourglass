import { fakeBrowser } from "wxt/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSettings, onSettingsChanged, setSettings } from "./settings";

describe("settings", () => {
  beforeEach(() => fakeBrowser.reset());

  it("returns defaults", async () => {
    expect(await getSettings()).toEqual({ statusBadges: true, adAge: true });
  });

  it("applies partial updates", async () => {
    await setSettings({ adAge: false });
    expect(await getSettings()).toEqual({ statusBadges: true, adAge: false });
  });

  it("notifies on change", async () => {
    const cb = vi.fn();
    onSettingsChanged(cb);
    await setSettings({ statusBadges: false });
    expect(cb).toHaveBeenCalledWith({ statusBadges: false, adAge: true });
  });
});
