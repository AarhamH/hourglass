import type { ScanVerdict } from "@hourglass/core";
import { Pill } from "@/components/common/pill";
import type { Tone } from "@/components/common/tone";

export const VERDICT_LABEL: Record<ScanVerdict, string> = {
  claimable: "Creator can invoice",
  no_rights: "No rights on file",
  expiring: "Rights end soon",
  covered: "Covered",
  not_creator: "Brand-only ad",
};

export const VERDICT_TONE: Record<ScanVerdict, Tone> = {
  claimable: "stop",
  no_rights: "warn",
  expiring: "warn",
  covered: "go",
  not_creator: "muted",
};

export function VerdictPill({ verdict }: { verdict: ScanVerdict }) {
  return <Pill tone={VERDICT_TONE[verdict]}>{VERDICT_LABEL[verdict]}</Pill>;
}
