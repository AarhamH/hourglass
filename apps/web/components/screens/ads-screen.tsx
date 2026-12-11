import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { AutoLinkForm } from "@/components/ads/auto-link-form";
import { AdsTable } from "@/components/ads/ads-table";
import { PasteAdsForm } from "@/components/ads/paste-ads-form";
import type { AutoLinkState } from "@/lib/ads/linking";
import type { PasteAdsState } from "@/lib/ads/paste";
import type { AdListItem } from "@/lib/data/ads";
import type { FormStateAction } from "@/lib/forms";
import { SECTION_ICONS } from "@/components/common/section-icons";

export type AdsScreenProps = {
  ads: AdListItem[];
  pasteAction: FormStateAction<PasteAdsState>;
  autoLinkAction: FormStateAction<AutoLinkState>;
};

export function AdsScreen({ ads, pasteAction, autoLinkAction }: AdsScreenProps) {
  const count = ads.length;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Ads"
        icon={<SECTION_ICONS.ads />}
        eyebrow={`${count} ${count === 1 ? "ad" : "ads"} tracked`}
        actions={<AutoLinkForm action={autoLinkAction} />}
      />
      <PasteAdsForm action={pasteAction} />
      {count === 0 ? (
        <EmptyState title="No ads yet." description="Paste ad IDs above to start matching them to usage rights." />
      ) : (
        <AdsTable ads={ads} />
      )}
    </div>
  );
}
