/** Returns the path if it is a safe same-origin relative path, otherwise null. */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith("/")) return null;
  if (next.startsWith("//") || next.includes("\\")) return null;
  for (const ch of next) if (ch.charCodeAt(0) < 0x20) return null;
  return next;
}
