import type { RightsStatus } from "@hourglass/core";

/** The app's semantic colour roles. Every status colour in the UI maps to one of these. */
export type Tone = "go" | "warn" | "stop" | "iris" | "muted";

// Full class strings (not template literals) so Tailwind can see them.

/** Soft background with matching text, for pills and badges. */
export const TONE_SOFT: Record<Tone, string> = {
  go: "bg-go-soft text-go",
  warn: "bg-warn-soft text-warn",
  stop: "bg-stop-soft text-stop",
  iris: "bg-iris-soft text-iris",
  muted: "bg-muted text-muted-foreground",
};

export const TONE_BORDER: Record<Tone, string> = {
  go: "border-go/30",
  warn: "border-warn/30",
  stop: "border-stop/30",
  iris: "border-iris/30",
  muted: "border-border",
};

/** Solid fill, for dots and markers. */
export const TONE_DOT: Record<Tone, string> = {
  go: "bg-go",
  warn: "bg-warn",
  stop: "bg-stop",
  iris: "bg-iris",
  muted: "bg-muted-foreground",
};

export const TONE_TEXT: Record<Tone, string> = {
  go: "text-go",
  warn: "text-warn",
  stop: "text-stop",
  iris: "text-iris",
  muted: "text-muted-foreground",
};

export const STATUS_TONE: Record<RightsStatus, Tone> = {
  ok: "go",
  expiring: "warn",
  expired: "stop",
  unknown: "muted",
};
