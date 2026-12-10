import type { CSSProperties } from "react";

/**
 * Stagger index for the `.rise` / `.land` entrance animations in globals.css.
 * Each step delays the element a little more than the one before it.
 */
export function stagger(index: number, style?: CSSProperties): CSSProperties {
  return { ...style, "--i": index };
}
