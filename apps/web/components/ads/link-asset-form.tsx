import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { SubmitButton } from "@/components/common/submit-button";
import type { FormAction } from "@/lib/forms";
import { Link2 } from "lucide-react";

const METHOD_OPTIONS = [
  { value: "ad_id", label: "Ad ID" },
  { value: "creative_id", label: "Creative ID" },
  { value: "manual", label: "Manual" },
];

/** Link the ad to one of the org's assets, recording how the match was made. */
export function LinkAssetForm({
  adId,
  assets,
  action,
}: {
  adId: string;
  assets: { id: string; name: string }[];
  action: FormAction;
}) {
  return (
    <form action={action} className="flex flex-wrap items-end gap-3 surface p-5">
      <input type="hidden" name="adId" value={adId} />
      <FormField htmlFor="assetId" label="Asset" className="min-w-48 flex-1">
        <NativeSelect
          id="assetId"
          name="assetId"
          required
          options={assets.map((a) => ({ value: a.id, label: a.name }))}
        />
      </FormField>
      <FormField htmlFor="method" label="Matched by" className="w-44">
        <NativeSelect id="method" name="method" options={METHOD_OPTIONS} defaultValue="manual" />
      </FormField>
      <SubmitButton pendingLabel="Linking" disabled={assets.length === 0}>
        <Link2 aria-hidden />
        Link asset
      </SubmitButton>
    </form>
  );
}
