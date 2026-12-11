import { createAdAgeOverlay, type AdAgeOverlay } from "../lib/ad-age/overlay";
import { watch } from "../lib/dom/observe";
import { sendGetSelectors } from "../lib/messages";
import { mountIsland } from "../lib/mount";
import { getSettings, onSettingsChanged } from "../lib/settings";

export default defineContentScript({
  matches: ["https://www.facebook.com/ads/library/*"],
  async main() {
    let overlay: AdAgeOverlay | null = null;
    let enabled = false;
    const isEnabled = (): boolean => enabled;
    let stopWatch: (() => void) | null = null;

    const stop = (): void => {
      enabled = false;
      stopWatch?.();
      overlay?.destroy();
      stopWatch = null;
      overlay = null;
    };

    const start = async (): Promise<void> => {
      if (enabled) return;
      enabled = true;
      const cfg = await sendGetSelectors();
      if (!isEnabled()) return;
      const today = new Date().toISOString().slice(0, 10);
      const container = document.querySelector('[role="main"]') ?? document.body;
      const created = createAdAgeOverlay({ root: document, cfg, mount: mountIsland, today });
      overlay = created;
      stopWatch = watch(container, () => created.refresh());
    };

    const apply = (adAge: boolean): void => {
      if (adAge) void start();
      else stop();
    };

    apply((await getSettings()).adAge);
    onSettingsChanged((s) => apply(s.adAge));
  },
});
