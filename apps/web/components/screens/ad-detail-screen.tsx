import { AdLinksList } from "@/components/ads/ad-links-list";
import { AdRightsBadge } from "@/components/ads/ad-rights-badge";
import { LinkAssetForm } from "@/components/ads/link-asset-form";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { PageHeader } from "@/components/common/page-header";
import { SubmitButton } from "@/components/common/submit-button";
import type { AdDetail } from "@/lib/data/ad-detail";
import type { FormAction } from "@/lib/forms";
import { Check } from "lucide-react";
import { SECTION_ICONS } from "@/components/common/section-icons";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export type AdDetailScreenProps = {
  detail: AdDetail;
  linkAction: FormAction;
  unlinkAction: FormAction;
  statusAction: FormAction;
};

export function AdDetailScreen({ detail, linkAction, unlinkAction, statusAction }: AdDetailScreenProps) {
  const { ad } = detail;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={ad.name ?? "Untitled ad"}
        icon={<SECTION_ICONS.ads />}
        eyebrow={`Ad ${ad.ad_id}${ad.partnership_handle ? ` · @${ad.partnership_handle}` : ""}`}
        actions={<AdRightsBadge status={detail.rightsStatus} />}
      />
      <form action={statusAction} className="flex items-end gap-3">
        <input type="hidden" name="adId" value={ad.id} />
        <FormField htmlFor="status" label="Ad status" className="w-44">
          <NativeSelect id="status" name="status" options={STATUS_OPTIONS} defaultValue={ad.status} />
        </FormField>
        <SubmitButton variant="outline" pendingLabel="Saving">
          <Check aria-hidden />
          Update
        </SubmitButton>
      </form>
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl">Linked assets</h2>
        <AdLinksList adId={ad.id} links={detail.links} unlinkAction={unlinkAction} />
      </section>
      <LinkAssetForm adId={ad.id} assets={detail.assets} action={linkAction} />
    </div>
  );
}
