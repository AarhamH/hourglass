export type DateFormat = "MM/DD/YYYY" | "DD/MM/YYYY" | "YYYY-MM-DD";

/** "2026-06-30" in the format the page's date field expects. */
export function formatForInput(iso: string, format: DateFormat = "MM/DD/YYYY"): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  if (format === "YYYY-MM-DD") return `${y}-${m}-${d}`;
  return format === "DD/MM/YYYY" ? `${d}/${m}/${y}` : `${m}/${d}/${y}`;
}

/**
 * Sets an input's value the way typing would, so framework-controlled fields (Ads Manager uses
 * React) see the change: the native value setter, then bubbling input and change events.
 */
export function setInputValue(input: HTMLInputElement, value: string): void {
  // Reflect.set with the input as receiver runs the prototype's setter, bypassing React's instance override.
  if (!Reflect.set(HTMLInputElement.prototype, "value", value, input)) input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  input.dispatchEvent(new Event("blur", { bubbles: true }));
}
