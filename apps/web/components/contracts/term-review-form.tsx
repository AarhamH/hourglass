import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmTermAction } from "@/app/(app)/contracts/[id]/review/actions";
import { ConfirmButton } from "@/components/contracts/confirm-button";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/dashboard/format";

export type ReviewTerm = {
  id: string;
  contract_id: string;
  asset_id: string | null;
  usage_type: string;
  channels: string[];
  start_date: string | null;
  end_date: string | null;
  exclusivity: boolean;
  exclusivity_scope: string | null;
  fee_basis: string | null;
  source_quote: string;
  source_page: number;
  confirmed_by: string | null;
  confirmed_at: string | null;
};

const selectClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none transition-[border-color,box-shadow] duration-200 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function TermReviewForm({
  term,
  assets,
  confirmedByEmail,
  index = 0,
  total = 1,
}: {
  index?: number;
  total?: number;
  term: ReviewTerm;
  assets: { id: string; name: string }[];
  confirmedByEmail: string | null;
}) {
  const confirmed = term.confirmed_by !== null;
  const id = term.id;
  return (
    <form
      action={confirmTermAction}
      style={{ "--i": index + 2 } as React.CSSProperties}
      className={cn(
        "rise relative overflow-hidden rounded-xl border bg-card",
        "before:absolute before:inset-y-0 before:left-0 before:w-1",
        confirmed ? "before:bg-go" : "before:bg-sand",
      )}
    >
      <input type="hidden" name="term_id" value={term.id} />
      <input type="hidden" name="contract_id" value={term.contract_id} />
      <div className="grid gap-8 p-6 pl-7 md:grid-cols-[1fr_1.25fr]">
        {/* Source first: read the contract's words, then check the fields against them. */}
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Term {index + 1} of {total} · page {term.source_page}
          </p>
          <blockquote className="text-lg leading-relaxed font-medium">
            &ldquo;{term.source_quote}&rdquo;
          </blockquote>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`usage-${id}`}>Usage type</Label>
            <select id={`usage-${id}`} name="usage_type" defaultValue={term.usage_type} className={selectClass}>
              <option value="organic">Organic</option>
              <option value="paid">Paid</option>
              <option value="whitelisting">Whitelisting</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`asset-${id}`}>Asset</Label>
            <select id={`asset-${id}`} name="asset_id" defaultValue={term.asset_id ?? ""} className={selectClass}>
              <option value="">Not linked</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 flex flex-col gap-2">
            <Label htmlFor={`channels-${id}`}>Channels</Label>
            <Input id={`channels-${id}`} name="channels" defaultValue={term.channels.join(", ")} placeholder="e.g. meta, tiktok" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`start-${id}`}>Start date</Label>
            <Input id={`start-${id}`} type="date" name="start_date" defaultValue={term.start_date ?? ""} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`end-${id}`}>End date</Label>
            <Input id={`end-${id}`} type="date" name="end_date" defaultValue={term.end_date ?? ""} />
          </div>
          <div className="col-span-2 flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground/75">
              <input type="checkbox" name="exclusivity" defaultChecked={term.exclusivity} className="size-4 accent-[var(--iris)]" />
              Exclusive
            </label>
            <Input
              id={`scope-${id}`}
              name="exclusivity_scope"
              aria-label="Exclusivity scope"
              defaultValue={term.exclusivity_scope ?? ""}
              placeholder="Scope, e.g. competing beauty brands"
            />
          </div>
          <div className="col-span-2 flex flex-col gap-2">
            <Label htmlFor={`fee-${id}`}>Fee basis</Label>
            <Input id={`fee-${id}`} name="fee_basis" defaultValue={term.fee_basis ?? ""} />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/40 px-6 py-3 pl-7">
        {confirmed ? (
          <p className="flex items-center gap-2 text-sm text-go">
            <span aria-hidden>✓</span> Confirmed by {confirmedByEmail ?? "unknown user"}
            {term.confirmed_at ? ` on ${formatDate(term.confirmed_at)}` : ""}
          </p>
        ) : (
          <p className="flex items-center gap-2 text-sm text-warn">
            <span aria-hidden className="size-1.5 rounded-full bg-warn" /> Waiting for a human check
          </p>
        )}
        <ConfirmButton confirmed={confirmed} />
      </div>
    </form>
  );
}
