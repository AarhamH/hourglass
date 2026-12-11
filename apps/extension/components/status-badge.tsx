import type { AdRightsStatus } from "@hourglass/core";
import { statusLabel } from "../lib/status-labels";

export type StatusBadgeEntry = { status: AdRightsStatus; endDate: string | null; adUrl: string };

export function StatusBadge({ entry }: { entry: StatusBadgeEntry }) {
  const { label, tone } = statusLabel(entry.status);
  return (
    <a className={`hg-badge hg-${tone}`} href={entry.adUrl} target="_blank" rel="noopener noreferrer">
      <span>{label}</span>
      {entry.endDate ? <span>{entry.endDate}</span> : null}
    </a>
  );
}
