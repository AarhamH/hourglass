/** Result of a settings form action shown back in the form. */
export type SettingsActionState = { ok: boolean; error?: string };

export const INITIAL_SETTINGS_STATE: SettingsActionState = { ok: false };
