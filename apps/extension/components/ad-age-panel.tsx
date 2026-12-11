import { appUrl } from "../lib/config";
import type { AdAgeSummary } from "../lib/ad-age/summary";
import { AdAgeCta } from "./ad-age-cta";

export function AdAgePanel({ summary, onSelect }: { summary: AdAgeSummary; onSelect: (adId: string) => void }) {
  return (
    <div className="hg-panel">
      <AdAgeCta count={summary.creatorOver90} href={`${appUrl("/")}?utm_source=ad_age_extension`} />
      <strong>Sort by age</strong>
      <ul>
        {summary.sorted.map((r) => (
          <li key={r.adId}>
            <button type="button" onClick={() => onSelect(r.adId)}>
              Ad {r.adId}: {r.days} days{r.isPartnership ? " (Creator)" : ""}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
