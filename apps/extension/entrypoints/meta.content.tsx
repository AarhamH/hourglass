import { watch } from "../lib/dom/observe";
import { detectPage } from "../lib/dom/scan";
import { sendGetSelectors, sendGetStatuses } from "../lib/messages";
import { mountIsland } from "../lib/mount";
import { createStatusOverlay } from "../lib/overlay/status-overlay";
import { getSettings, onSettingsChanged } from "../lib/settings";

export default defineContentScript({
  matches: [
    "https://www.facebook.com/ads/library/*",
    "https://adsmanager.facebook.com/*",
    "https://business.facebook.com/*",
  ],
  runAt: "document_idle",
  async main() {
    let stopWatching: (() => void) | undefined;
    let generation = 0;

    function clear(): void {
      generation++;
      stopWatching?.();
      stopWatching = undefined;
    }

    async function start(): Promise<void> {
      clear();
      const gen = generation;
      const settings = await getSettings();
      if (!settings.statusBadges) return;
      const page = detectPage(location);
      if (!page) return;
      const cfg = await sendGetSelectors();
      if (gen !== generation) return;
      const overlay = createStatusOverlay({
        root: document,
        cfg,
        page,
        getStatuses: sendGetStatuses,
        mount: mountIsland,
      });
      await overlay.refresh();
      const container =
        page === "adsManager"
          ? document.querySelector(cfg.adsManager.root)
          : (document.querySelector(cfg.adLibrary.card)?.parentElement ?? document.body);
      if (gen !== generation || !container) return;
      stopWatching = watch(container, () => void overlay.refresh());
    }

    onSettingsChanged((s) => {
      if (!s.statusBadges) {
        clear();
        document.querySelectorAll("hg-root").forEach((el) => el.remove());
        return;
      }
      void start();
    });
    await start();
  },
});
