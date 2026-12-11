import type { MetaSelectors } from "@hourglass/schema";
import { createElement, type ReactNode } from "react";
import { EndDateBanner } from "../../components/end-date-banner";
import { formatForInput, setInputValue } from "../dom/fill-date";
import type { GetStatusesResponse } from "../messages";
import type { MountPosition } from "../mount";

export type EndDateGuardDeps = {
  root: Document;
  cfg: MetaSelectors;
  /** Platform ad IDs the open editor applies to (from the URL and the selected rows). */
  adIdsInView: () => string[];
  getStatuses: (adIds: string[]) => Promise<GetStatusesResponse>;
  mount: (
    anchor: Element,
    node: ReactNode,
    opts: { position: MountPosition },
  ) => { update: (node: ReactNode) => void; unmount: () => void };
  watch: (target: Element, onChange: () => void) => () => void;
};

/** The earliest rights end date among the ads, or null when none of them has one. */
export function earliestRightsEnd(response: GetStatusesResponse, adIds: string[]): string | null {
  if (!response.ok) return null;
  const dates = adIds
    .flatMap((id) => {
      const entry = response.statuses[id];
      return entry && entry.status !== "unlinked" && entry.endDate ? [entry.endDate] : [];
    })
    .sort();
  return dates[0] ?? null;
}

const DISPLAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * Watches Ads Manager for the ad set's end-date field. When the ads being edited have usage rights
 * that end, shows a banner beside the field that sets the ad set to end on that day.
 */
export function installEndDateGuard(deps: EndDateGuardDeps): () => void {
  const { root, cfg, adIdsInView, getStatuses, mount, watch } = deps;
  const selector = cfg.adsManager.scheduleEndDate;
  if (!selector) return () => undefined;
  const format = cfg.adsManager.dateFormat ?? "MM/DD/YYYY";

  type Shown = { input: HTMLInputElement; key: string; island?: { unmount: () => void } };
  let current: Shown | undefined;

  function clear(): void {
    current?.island?.unmount();
    current = undefined;
  }

  async function check(): Promise<void> {
    const input = root.querySelector<HTMLInputElement>(selector ?? "");
    const ids = [...new Set(adIdsInView())].sort();
    const key = ids.join(",");
    if (!input || ids.length === 0) {
      clear();
      return;
    }
    if (current?.input === input && current.key === key) return;
    clear();
    const token: Shown = { input, key };
    current = token;
    const endDate = earliestRightsEnd(await getStatuses(ids), ids);
    if (current !== token || !endDate) return;

    const value = formatForInput(endDate, format);
    const label = DISPLAY.format(new Date(`${endDate}T00:00:00Z`));
    const anchor = input.parentElement ?? input;
    const render = (applied: boolean): ReactNode =>
      createElement(EndDateBanner, {
        endDateLabel: label,
        applied,
        onApply: () => {
          setInputValue(input, value);
          island.update(render(true));
        },
      });
    const island = mount(anchor, render(input.value === value), { position: "after" });
    token.island = island;
  }

  const target = root.querySelector(cfg.adsManager.root) ?? root.body;
  const stopWatching = watch(target, () => void check());
  void check();
  return () => {
    stopWatching();
    clear();
  };
}
