import type { MetaSelectors } from "@hourglass/schema";
import { createElement } from "react";
import { AdAgeChip } from "../../components/ad-age-chip";
import { AdAgePanel } from "../../components/ad-age-panel";
import { scanAdLibrary } from "../dom/scan";
import type { Island, mountIsland } from "../mount";
import { daysRunning, parseStartedRunning } from "./parse";
import { summarizeAdAge, type AdAgeItem } from "./summary";

export type AdAgeOverlay = { refresh: () => void; destroy: () => void };

export function createAdAgeOverlay(opts: {
  root: ParentNode;
  cfg: MetaSelectors;
  mount: typeof mountIsland;
  today: string;
}): AdAgeOverlay {
  const { root, cfg, mount, today } = opts;
  const islands = new Set<Island>();
  const cards = new Map<string, Element>();

  const onSelect = (adId: string): void => {
    cards.get(adId)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  function refresh(): void {
    const items: AdAgeItem[] = [];
    cards.clear();
    for (const ad of scanAdLibrary(root, cfg)) {
      const startIso = ad.startedRunningText ? parseStartedRunning(ad.startedRunningText) : null;
      if (!startIso) continue;
      cards.set(ad.adId, ad.el);
      items.push({ adId: ad.adId, startIso, isPartnership: ad.isPartnership });
      const chip = createElement(AdAgeChip, {
        days: daysRunning(startIso, today),
        isPartnership: ad.isPartnership,
      });
      islands.add(mount(ad.el, chip, { position: "append" }));
    }
    const doc = (root as Node).ownerDocument ?? (root as Document);
    const panel = createElement(AdAgePanel, { summary: summarizeAdAge(items, today), onSelect });
    islands.add(mount(doc.body, panel, { position: "append" }));
  }

  function destroy(): void {
    for (const i of islands) i.unmount();
    islands.clear();
    cards.clear();
  }

  refresh();
  return { refresh, destroy };
}
