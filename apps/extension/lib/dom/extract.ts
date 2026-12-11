import type { MetaSelectors } from "@hourglass/schema";

export type Extractor = MetaSelectors["adLibrary"]["adId"];

export function extract(el: Element, ex: Extractor): string | null {
  const target = ex.selector === "body" || el.matches(ex.selector) ? el : el.querySelector(ex.selector);
  if (!target) return null;
  const text = ex.attribute ? target.getAttribute(ex.attribute) : target.textContent;
  if (!text) return null;
  let re: RegExp;
  try {
    re = new RegExp(ex.pattern);
  } catch {
    return null;
  }
  const m = re.exec(text);
  if (!m) return null;
  return (m[1] ?? m[0]).trim();
}
