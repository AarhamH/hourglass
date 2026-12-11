import { watch } from "../lib/dom/observe";
import { detectPage, scanAdsManager } from "../lib/dom/scan";
import { sendGetSelectors, sendGetStatuses } from "../lib/messages";
import { mountIsland, unmountAll } from "../lib/mount";
import { installDuplicateGuard } from "../lib/overlay/duplicate-guard";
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

    const guard: { off?: () => void } = {};
    const stop = () => {
      guard.off?.();
      guard.off = undefined;
    };
    const sync = async (on: boolean) => {
      stop();
      if (!on || detectPage(location) !== "adsManager") return;
      const cfg = await sendGetSelectors();
      stop();
      guard.off = installDuplicateGuard({
        root: document,
        cfg,
        statusFor: controller.statusFor,
        selectedAdIds: () =>
          scanAdsManager(document, cfg)
            .filter((r) => r.row.querySelector('input[type="checkbox"]:checked, [aria-checked="true"]'))
            .map((r) => r.adId),
        showWarning: mountIsland,
      });
    };
    onSettingsChanged((s) => void sync(s.statusBadges));
    await sync((await getSettings()).statusBadges);
  },
});
