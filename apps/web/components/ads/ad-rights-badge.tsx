import type { AdRightsStatus } from "@hourglass/core";
import { Pill } from "@/components/common/pill";
import { STATUS_TONE, type Tone } from "@/components/common/tone";

const TONE: Record<AdRightsStatus, Tone> = {
  ...STATUS_TONE,
  expired_running: "stop",
  unlinked: "muted",
};

const LABEL: Record<AdRightsStatus, string> = {
  ok: "Cleared",
  expiring: "Expiring",
  expired: "Expired",
  unknown: "Unknown",
  expired_running: "Expired & running",
  unlinked: "Unlinked",
};

/** An ad's rights status. "Expired & running" is the one that needs action today. */
export function AdRightsBadge({ status }: { status: AdRightsStatus }) {
  return <Pill tone={TONE[status]}>{LABEL[status]}</Pill>;
}
