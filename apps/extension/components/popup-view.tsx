import type { Connection } from "../lib/connection";
import type { Settings } from "../lib/settings";

export type PopupViewProps = {
  connection: Connection | null;
  settings: Settings;
  onToggle: (key: keyof Settings, value: boolean) => void;
  onOpen?: (url: string) => void;
  appUrl: string;
};

export function PopupView({ connection, settings, onToggle, onOpen, appUrl }: PopupViewProps) {
  const signedOut = connection?.state === "signed_out";
  const link = (href: string, label: string) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        if (onOpen) {
          e.preventDefault();
          onOpen(href);
        }
      }}
    >
      {label}
    </a>
  );
  return (
    <main className="popup">
      <h1>Hourglass</h1>
      <p className="conn">
        {connection === null && "Checking connection..."}
        {connection?.state === "signed_in" && `Signed in to ${connection.orgName}`}
        {connection?.state === "offline" && "Can't reach Hourglass right now."}
        {signedOut && link(`${appUrl}/login`, "Sign in to Hourglass")}
      </p>
      <p>{link(`${appUrl}/`, "Open dashboard")}</p>
      <label>
        <input
          type="checkbox"
          checked={settings.statusBadges && !signedOut}
          disabled={signedOut}
          onChange={(e) => onToggle("statusBadges", e.target.checked)}
        />
        Rights badges (Hourglass account)
      </label>
      {signedOut && <p className="hint">Sign in to show rights badges.</p>}
      <label>
        <input type="checkbox" checked={settings.adAge} onChange={(e) => onToggle("adAge", e.target.checked)} />
        Ad Age (free)
      </label>
    </main>
  );
}
