import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmTermAction } from "@/app/(app)/contracts/[id]/review/actions";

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

const selectClass = "border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm";

export function TermReviewForm({
  term,
  assets,
  confirmedByEmail,
}: {
  term: ReviewTerm;
  assets: { id: string; name: string }[];
  confirmedByEmail: string | null;
}) {
  const confirmed = term.confirmed_by !== null;
  const id = term.id;
  return (
    <form action={confirmTermAction} className="grid gap-6 rounded-lg border p-4 md:grid-cols-2">
      <input type="hidden" name="term_id" value={term.id} />
      <input type="hidden" name="contract_id" value={term.contract_id} />
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`usage-${id}`}>Usage type</Label>
          <select id={`usage-${id}`} name="usage_type" defaultValue={term.usage_type} className={selectClass}>
            <option value="organic">organic</option>
            <option value="paid">paid</option>
            <option value="whitelisting">whitelisting</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`channels-${id}`}>Channels (comma-separated)</Label>
          <Input id={`channels-${id}`} name="channels" defaultValue={term.channels.join(", ")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor={`start-${id}`}>Start date</Label>
            <Input id={`start-${id}`} type="date" name="start_date" defaultValue={term.start_date ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`end-${id}`}>End date</Label>
            <Input id={`end-${id}`} type="date" name="end_date" defaultValue={term.end_date ?? ""} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="exclusivity" defaultChecked={term.exclusivity} />
          Exclusivity
        </label>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`scope-${id}`}>Exclusivity scope</Label>
          <Input id={`scope-${id}`} name="exclusivity_scope" defaultValue={term.exclusivity_scope ?? ""} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`fee-${id}`}>Fee basis</Label>
          <Input id={`fee-${id}`} name="fee_basis" defaultValue={term.fee_basis ?? ""} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`asset-${id}`}>Asset</Label>
          <select id={`asset-${id}`} name="asset_id" defaultValue={term.asset_id ?? ""} className={selectClass}>
            <option value="">(none)</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <blockquote className="border-l-4 pl-3 text-sm italic">{term.source_quote}</blockquote>
        <p className="text-muted-foreground text-sm">Page {term.source_page}</p>
        {confirmed ? (
          <p className="text-sm font-medium">
            Confirmed by {confirmedByEmail ?? "unknown user"} on{" "}
            {term.confirmed_at ? new Date(term.confirmed_at).toLocaleDateString() : "unknown date"}
          </p>
        ) : (
          <p className="text-muted-foreground text-sm">Not yet confirmed</p>
        )}
        <div>
          <Button type="submit">{confirmed ? "Save and re-confirm" : "Confirm"}</Button>
        </div>
      </div>
    </form>
  );
}
