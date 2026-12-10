export function normalizeHandle(input: string): string | null {
  let h = input.trim().toLowerCase();
  h = h.replace(/^https:\/\/(www\.)?instagram\.com\//, "").replace(/^https:\/\/(www\.)?tiktok\.com\/@/, "");
  h = h.replace(/\/+$/, "");
  h = h.replace(/^@/, "");
  return /^[a-z0-9._]{1,30}$/.test(h) ? h : null;
}
