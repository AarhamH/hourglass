"use client";

import { type RefObject, useEffect } from "react";

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable;
}

/** Focuses `ref` when `key` is pressed anywhere on the page, unless the user is typing. */
export function useFocusShortcut(ref: RefObject<HTMLElement | null>, key: string): void {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === key && !isTyping(e.target) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        ref.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [ref, key]);
}
