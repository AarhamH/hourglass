import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import css from "../components/styles.css?inline";

export type MountPosition = "before" | "after" | "append";
export type Island = { update: (node: ReactNode) => void; unmount: () => void };

class HgRoot extends HTMLElement {}
if (typeof customElements !== "undefined" && !customElements.get("hg-root")) {
  customElements.define("hg-root", HgRoot);
}

const islands = new WeakMap<Element, Island>();

export function mountIsland(anchor: Element, node: ReactNode, opts: { position: MountPosition }): Island {
  const existing = islands.get(anchor);
  if (existing) {
    existing.update(node);
    return existing;
  }
  const host = document.createElement("hg-root");
  if (opts.position === "before") anchor.before(host);
  else if (opts.position === "after") anchor.after(host);
  else anchor.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = css;
  const container = document.createElement("div");
  shadow.append(style, container);
  const root = createRoot(container);
  const island: Island = {
    update: (n) => root.render(n),
    unmount: () => {
      root.unmount();
      host.remove();
      anchor.removeAttribute("data-hg-mounted");
      islands.delete(anchor);
    },
  };
  anchor.setAttribute("data-hg-mounted", "");
  islands.set(anchor, island);
  island.update(node);
  return island;
}
