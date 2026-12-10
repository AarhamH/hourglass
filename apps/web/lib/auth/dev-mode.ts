// Local-only auth bypass. The flag itself is read in `@/lib/env/server`.
export { isDevAuthEnabled } from "@/lib/env/server";

export const DEV_USER_EMAIL = "dev@hourglass.local";
export const DEV_USER_PASSWORD = "hourglass-dev-password";

/** Product feature flags. Typed as `boolean` so call sites keep both branches. */
export const FEATURES: Readonly<{ magicLink: boolean }> = {
  // Magic-link sign-in is switched off for now.
  magicLink: false,
};
