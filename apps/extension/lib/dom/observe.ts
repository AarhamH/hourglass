import { OBSERVER_DEBOUNCE_MS } from "../config";

function insideOwn(node: Node): boolean {
  const el = node instanceof Element ? node : node.parentElement;
  return !!el?.closest("hg-root");
}

export function watch(target: Element, onChange: () => void, delayMs: number = OBSERVER_DEBOUNCE_MS): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const mo = new MutationObserver((records) => {
    if (records.every((r) => insideOwn(r.target))) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      onChange();
    }, delayMs);
  });
  mo.observe(target, { childList: true, subtree: true });
  return () => {
    mo.disconnect();
    clearTimeout(timer);
  };
}
