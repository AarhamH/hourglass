// Local-only auth bypass. Enabled by HOURGLASS_DEV_AUTH=1 (set by `pnpm dev`)
// and always off in production builds.
export const DEV_USER_EMAIL = "dev@hourglass.local";
export const DEV_USER_PASSWORD = "hourglass-dev-password";

// Magic-link sign-in is switched off for now.
export const MAGIC_LINK_ENABLED = false;

export function isDevAuthEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.HOURGLASS_DEV_AUTH === "1";
}
