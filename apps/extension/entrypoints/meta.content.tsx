import { watch } from "../lib/dom/observe";
import { detectPage } from "../lib/dom/scan";
import { sendGetSelectors, sendGetStatuses } from "../lib/messages";
import { mountIsland, unmountAll } from "../lib/mount";
import { startStatusBadges } from "../lib/overlay/controller";
import { getSettings, onSettingsChanged } from "../lib/settings";

export default defineContentScript({
  matches: [
    "https://www.facebook.com/ads/library/*",
    "https://adsmanager.facebook.com/*",
    "https://business.facebook.com/*",
  ],
  runAt: "document_idle",
  async main() {
    const controller = startStatusBadges({
      root: document,
      getSettings,
      onSettingsChanged,
      detectPage: () => detectPage(location),
      loadSelectors: sendGetSelectors,
      getStatuses: sendGetStatuses,
      mount: mountIsland,
      unmountAll,
      watch,
    });
    await controller.start();
  },
});
