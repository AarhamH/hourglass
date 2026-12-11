import { createElement } from "react";
import { CreatorScanPanel } from "../components/creator-scan-panel";
import { appUrl } from "../lib/config";
import { collectCreatorScan } from "../lib/creator-scan/collect";
import { watch } from "../lib/dom/observe";
import { detectPage, scanAdsManager } from "../lib/dom/scan";
import { sendCreatorScan, sendGetSelectors, sendGetStatuses } from "../lib/messages";
import { mountIsland, unmountAll } from "../lib/mount";
import { installDuplicateGuard } from "../lib/overlay/duplicate-guard";
import { installEndDateGuard } from "../lib/overlay/end-date-guard";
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

    const guard: { off: (() => void)[] } = { off: [] };
    const stop = () => {
      for (const off of guard.off) off();
      guard.off = [];
    };
    const sync = async (on: boolean) => {
      stop();
      const page = detectPage(location);
      if (!on || !page) return;
      const cfg = await sendGetSelectors();
      stop();
      if (page === "adLibrary") {
        // The creator's-eye scan: check every public ad on this page against the brand's contracts.
        const panel = mountIsland(
          document.body,
          createElement(CreatorScanPanel, {
            onScan: () => sendCreatorScan(collectCreatorScan(document, cfg, location.href)),
            signInUrl: appUrl("/login"),
          }),
          { position: "append" },
        );
        guard.off.push(() => panel.unmount());
        return;
      }
      const selectedAdIds = () =>
        scanAdsManager(document, cfg)
          .filter((r) => r.row.querySelector('input[type="checkbox"]:checked, [aria-checked="true"]'))
          .map((r) => r.adId);
      guard.off.push(
        installDuplicateGuard({
          root: document,
          cfg,
          statusFor: controller.statusFor,
          selectedAdIds,
          showWarning: mountIsland,
        }),
        installEndDateGuard({
          root: document,
          cfg,
          adIdsInView: () => [...adIdsFromUrl(location.href), ...selectedAdIds()],
          getStatuses: sendGetStatuses,
          mount: mountIsland,
          watch,
        }),
      );
    };
    onSettingsChanged((s) => void sync(s.statusBadges));
    await sync((await getSettings()).statusBadges);
  },
});

/** Ads Manager puts the ads being edited in the URL, e.g. `selected_ad_ids=1,2`. */
function adIdsFromUrl(href: string): string[] {
  const raw = new URL(href).searchParams.get("selected_ad_ids") ?? "";
  return raw.split(",").filter((id) => /^\d{1,30}$/.test(id));
}
