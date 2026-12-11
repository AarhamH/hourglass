import type { MetaSelectors } from "@hourglass/schema";
import { createElement, type ReactNode } from "react";
import { StatusBadge } from "../../components/status-badge";
import { scanAdLibrary, scanAdsManager, type PageKind } from "../dom/scan";
import type { GetStatusesResponse } from "../messages";
import type { MountPosition } from "../mount";
import type { AdStatusEntry } from "../status/types";

export type StatusOverlayDeps = {
  root: ParentNode;
  cfg: MetaSelectors;
  page: PageKind;
  getStatuses: (adIds: string[]) => Promise<GetStatusesResponse>;
  mount: (anchor: Element, node: ReactNode, opts: { position: MountPosition }) => unknown;
};

export type StatusOverlay = {
  refresh: () => Promise<void>;
  statusFor: (adId: string) => AdStatusEntry | undefined;
  /** Clears the unauthenticated stop so the next refresh retries (call on page change). */
  reset: () => void;
};

type Target = { adId: string; anchor: Element; position: MountPosition };

export function createStatusOverlay(deps: StatusOverlayDeps): StatusOverlay {
  const { root, cfg, page, getStatuses, mount } = deps;
  const known = new Map<string, AdStatusEntry>();
  let stopped = false;

  function targets(): Target[] {
    if (page === "adLibrary") {
      return scanAdLibrary(root, cfg).map((a) => ({ adId: a.adId, anchor: a.el, position: "append" as const }));
    }
    return scanAdsManager(root, cfg).map((r) => ({
      adId: r.adId,
      anchor: r.row.querySelector(cfg.adsManager.adId.selector) ?? r.row,
      position: "after" as const,
    }));
  }

  async function refresh(): Promise<void> {
    if (stopped) return;
    const found = targets();
    if (found.length === 0) return;
    const ids = [...new Set(found.map((t) => t.adId))];
    const res = await getStatuses(ids);
    if (!res.ok) {
      if (res.reason === "unauthenticated") stopped = true;
      return;
    }
    for (const t of found) {
      const entry = res.statuses[t.adId];
      if (!entry) continue;
      known.set(t.adId, entry);
      mount(t.anchor, createElement(StatusBadge, { entry }), { position: t.position });
    }
  }

  return {
    refresh,
    statusFor: (adId) => known.get(adId),
    reset: () => {
      stopped = false;
    },
  };
}
