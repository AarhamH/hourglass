import type { AdRightsStatus } from "@hourglass/core";
import type { MetaSelectors } from "@hourglass/schema";
import { createElement, type ReactNode } from "react";
import { DuplicateWarning } from "../../components/duplicate-warning";
import type { MountPosition } from "../mount";
import type { AdStatusEntry } from "../status/types";

export type DuplicateGuardDeps = {
  root: Document;
  cfg: MetaSelectors;
  statusFor: (adId: string) => AdStatusEntry | undefined;
  selectedAdIds: () => string[];
  showWarning: (anchor: Element, node: ReactNode, opts: { position: MountPosition }) => { unmount: () => void };
};

const SEVERITY: Partial<Record<AdRightsStatus, number>> = { expiring: 1, expired: 2, expired_running: 3 };
const severity = (e: AdStatusEntry | undefined): number => (e ? (SEVERITY[e.status] ?? 0) : 0);

export function installDuplicateGuard(deps: DuplicateGuardDeps): () => void {
  const { root, cfg, statusFor, selectedAdIds, showWarning } = deps;
  let bypass = false;
  let island: { unmount: () => void } | undefined;

  function worst(): AdStatusEntry | undefined {
    let found: AdStatusEntry | undefined;
    for (const id of selectedAdIds()) {
      const entry = statusFor(id);
      if (severity(entry) > severity(found)) found = entry;
    }
    return found;
  }

  function close(): void {
    island?.unmount();
    island = undefined;
  }

  function onClick(e: Event): void {
    if (bypass) {
      bypass = false;
      return;
    }
    const target = e.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLElement>(cfg.adsManager.duplicateTrigger);
    if (!trigger) return;
    const entry = worst();
    if (!entry) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    close();
    island = showWarning(
      root.body,
      createElement(DuplicateWarning, {
        status: entry.status,
        endDate: entry.endDate,
        onCancel: close,
        onContinue: () => {
          close();
          bypass = true;
          trigger.click();
          bypass = false;
        },
      }),
      { position: "append" },
    );
  }

  root.addEventListener("click", onClick, true);
  return () => {
    root.removeEventListener("click", onClick, true);
    close();
  };
}
