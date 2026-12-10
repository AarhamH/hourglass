import { FormField } from "@/components/common/form-field";
import { stagger } from "@/components/common/motion";
import { NativeSelect, type NativeSelectOption } from "@/components/common/native-select";
import { SubmitButton } from "@/components/common/submit-button";
import { Input } from "@/components/ui/input";
import { TERM_FIELDS } from "@/lib/contracts/term-form";
import { formatDate } from "@/lib/dashboard/format";
import type { AssetOption, ReviewTerm } from "@/lib/data/contracts";
import { USAGE_TYPES, type UsageType } from "@/lib/db/types";
import type { FormAction } from "@/lib/forms";
import { cn } from "@/lib/utils";

const USAGE_LABEL: Record<UsageType, string> = { organic: "Organic", paid: "Paid", whitelisting: "Whitelisting" };
const USAGE_OPTIONS: NativeSelectOption[] = USAGE_TYPES.map((value) => ({ value, label: USAGE_LABEL[value] }));

export type TermReviewFormProps = {
  term: ReviewTerm;
  assets: AssetOption[];
  action: FormAction;
  index?: number;
  total?: number;
};

/** One extracted term, shown beside its source quote, for a person to correct and confirm. */
export function TermReviewForm({ term, assets, action, index = 0, total = 1 }: TermReviewFormProps) {
  const confirmed = term.confirmed_by !== null;
  const fieldId = (name: string) => `${name}-${term.id}`;
  const assetOptions: NativeSelectOption[] = [
    { value: "", label: "Not linked" },
    ...assets.map((a) => ({ value: a.id, label: a.name })),
  ];
  return (
    <form
      action={action}
      style={stagger(index + 2)}
      className={cn(
        "relative rise overflow-hidden rounded-xl border bg-card",
        "before:absolute before:inset-y-0 before:left-0 before:w-1",
        confirmed ? "before:bg-go" : "before:bg-sand",
      )}
    >
      <input type="hidden" name={TERM_FIELDS.termId} value={term.id} />
      <input type="hidden" name={TERM_FIELDS.contractId} value={term.contract_id} />
      <div className="grid gap-8 p-6 pl-7 md:grid-cols-[1fr_1.25fr]">
        {/* Source first: read the contract's words, then check the fields against them. */}
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Term {index + 1} of {total} · page {term.source_page}
          </p>
          <blockquote className="text-lg leading-relaxed font-medium">&ldquo;{term.source_quote}&rdquo;</blockquote>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-4">
          <FormField htmlFor={fieldId("usage")} label="Usage type">
            <NativeSelect
              id={fieldId("usage")}
              name={TERM_FIELDS.usageType}
              defaultValue={term.usage_type}
              options={USAGE_OPTIONS}
            />
          </FormField>
          <FormField htmlFor={fieldId("asset")} label="Asset">
            <NativeSelect
              id={fieldId("asset")}
              name={TERM_FIELDS.assetId}
              defaultValue={term.asset_id ?? ""}
              options={assetOptions}
            />
          </FormField>
          <FormField htmlFor={fieldId("channels")} label="Channels" className="col-span-2">
            <Input
              id={fieldId("channels")}
              name={TERM_FIELDS.channels}
              defaultValue={term.channels.join(", ")}
              placeholder="e.g. meta, tiktok"
            />
          </FormField>
          <FormField htmlFor={fieldId("start")} label="Start date">
            <Input
              id={fieldId("start")}
              type="date"
              name={TERM_FIELDS.startDate}
              defaultValue={term.start_date ?? ""}
            />
          </FormField>
          <FormField htmlFor={fieldId("end")} label="End date">
            <Input id={fieldId("end")} type="date" name={TERM_FIELDS.endDate} defaultValue={term.end_date ?? ""} />
          </FormField>
          <div className="col-span-2 flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground/75">
              <input
                type="checkbox"
                name={TERM_FIELDS.exclusivity}
                defaultChecked={term.exclusivity}
                className="size-4 accent-[var(--iris)]"
              />
              Exclusive
            </label>
            <Input
              id={fieldId("scope")}
              name={TERM_FIELDS.exclusivityScope}
              aria-label="Exclusivity scope"
              defaultValue={term.exclusivity_scope ?? ""}
              placeholder="Scope, e.g. competing beauty brands"
            />
          </div>
          <FormField htmlFor={fieldId("fee")} label="Fee basis" className="col-span-2">
            <Input id={fieldId("fee")} name={TERM_FIELDS.feeBasis} defaultValue={term.fee_basis ?? ""} />
          </FormField>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/40 px-6 py-3 pl-7">
        {confirmed ? (
          <p className="flex items-center gap-2 text-sm text-go">
            <span aria-hidden>✓</span> Confirmed by {term.confirmedByEmail ?? "unknown user"}
            {term.confirmed_at ? ` on ${formatDate(term.confirmed_at)}` : ""}
          </p>
        ) : (
          <p className="flex items-center gap-2 text-sm text-warn">
            <span aria-hidden className="size-1.5 rounded-full bg-warn" /> Waiting for a human check
          </p>
        )}
        <SubmitButton pendingLabel="Saving…" className="min-w-36">
          {confirmed ? "Save and re-confirm" : "Confirm term"}
        </SubmitButton>
      </div>
    </form>
  );
}
