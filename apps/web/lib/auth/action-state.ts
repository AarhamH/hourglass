/** State returned by the magic-link login action to its form. */
export type LoginState = { ok: boolean; error?: string };

/** State returned by the local dev-login action to its form. */
export type DevLoginState = { error?: string };
