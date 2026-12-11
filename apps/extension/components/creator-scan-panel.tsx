import { useState } from "react";
import type { CreatorScanResult } from "../lib/creator-scan/client";

export type CreatorScanPanelProps = {
  /** Collects the visible ads and sends them to Hourglass. */
  onScan: () => Promise<CreatorScanResult>;
  signInUrl: string;
};

type State = { kind: "idle" } | { kind: "scanning" } | { kind: "done"; result: CreatorScanResult };

/** "See what creators see": one click checks every ad on this Ad Library page against the brand's contracts. */
export function CreatorScanPanel({ onScan, signInUrl }: CreatorScanPanelProps) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const scan = async () => {
    setState({ kind: "scanning" });
    setState({ kind: "done", result: await onScan() });
  };

  if (state.kind === "done" && state.result.ok) {
    const { summary, reportUrl } = state.result;
    const atRisk = summary.claimable + summary.no_rights;
    return (
      <div className="hg-scan" role="status">
        <p className="hg-scan-title">What a creator sees</p>
        <p className={`hg-scan-big ${atRisk ? "hg-bad" : "hg-good"}`}>{atRisk}</p>
        <p>
          {atRisk === 0
            ? `of ${summary.total} ads could be invoiced. You're covered.`
            : `of ${summary.total} ads a creator could act on today: ${summary.claimable} live after rights ended, ${summary.no_rights} with no rights on file.`}
        </p>
        <a className="hg-scan-cta" href={reportUrl} target="_blank" rel="noreferrer">
          Open evidence report
        </a>
      </div>
    );
  }

  const failed = state.kind === "done" && !state.result.ok ? state.result.reason : null;
  return (
    <div className="hg-scan">
      <p className="hg-scan-title">Hourglass</p>
      <p>Creators check this page to find ads running past their licence. Check it first.</p>
      {failed === "unauthenticated" ? (
        <p role="alert">
          <a href={signInUrl} target="_blank" rel="noreferrer">
            Sign in to Hourglass
          </a>{" "}
          to scan.
        </p>
      ) : null}
      {failed === "network" ? <p role="alert">Couldn&apos;t reach Hourglass. Try again.</p> : null}
      <button type="button" onClick={() => void scan()} disabled={state.kind === "scanning"}>
        {state.kind === "scanning" ? "Scanning…" : "See what creators see"}
      </button>
    </div>
  );
}
