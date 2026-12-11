import type { MetaSelectors } from "@hourglass/schema";
import type { PageKind } from "../dom/scan";
import type { Settings } from "../settings";
import { createStatusOverlay, type StatusOverlayDeps } from "./status-overlay";

export type ControllerDeps = {
  root: Document;
  getSettings: () => Promise<Settings>;
  onSettingsChanged: (cb: (s: Settings) => void) => () => void;
  detectPage: () => PageKind | null;
  loadSelectors: () => Promise<MetaSelectors>;
  getStatuses: StatusOverlayDeps["getStatuses"];
  mount: StatusOverlayDeps["mount"];
  unmountAll: () => void;
  watch: (target: Element, onChange: () => void) => () => void;
};

export function startStatusBadges(deps: ControllerDeps): { start: () => Promise<void> } {
  let stopWatching: (() => void) | undefined;
  let generation = 0;

  function clear(): void {
    generation++;
    stopWatching?.();
    stopWatching = undefined;
    deps.unmountAll();
  }

  async function start(): Promise<void> {
    clear();
    const gen = generation;
    const settings = await deps.getSettings();
    if (!settings.statusBadges) return;
    const page = deps.detectPage();
    if (!page) return;
    const cfg = await deps.loadSelectors();
    if (gen !== generation) return;
    const overlay = createStatusOverlay({
      root: deps.root,
      cfg,
      page,
      getStatuses: deps.getStatuses,
      mount: deps.mount,
    });
    await overlay.refresh();
    const container =
      page === "adsManager"
        ? deps.root.querySelector(cfg.adsManager.root)
        : (deps.root.querySelector(cfg.adLibrary.card)?.parentElement ?? deps.root.body);
    if (gen !== generation || !container) return;
    stopWatching = deps.watch(container, () => void overlay.refresh());
  }

  deps.onSettingsChanged((s) => {
    if (!s.statusBadges) clear();
    else void start();
  });

  return { start };
}
