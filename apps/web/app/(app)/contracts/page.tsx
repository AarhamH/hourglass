import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { SandGlass } from "@/components/brand/sandglass";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/dashboard/format";
import { reviewStatus, type ReviewTone } from "@/lib/contracts/review-status";

const TONE: Record<ReviewTone, string> = {
  go: "bg-go-soft text-go",
  warn: "bg-warn-soft text-warn",
  stop: "bg-stop-soft text-stop",
  iris: "bg-iris-soft text-iris",
  muted: "bg-muted text-muted-foreground",
};

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { orgId } = await getCurrentOrg(supabase);
  const { data: contracts } = await supabase
    .from("contracts")
    .select("id, file_name, extraction_status, created_at, creator_id")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  const { data: creators } = await supabase.from("creators").select("id, name").eq("org_id", orgId);
  const creatorName = new Map((creators ?? []).map((c) => [c.id, c.name]));
  const { data: terms } = await supabase.from("rights_terms").select("contract_id, confirmed_by").eq("org_id", orgId);
  const termCounts = new Map<string, { total: number; unconfirmed: number }>();
  for (const t of terms ?? []) {
    const c = termCounts.get(t.contract_id) ?? { total: 0, unconfirmed: 0 };
    c.total += 1;
    if (t.confirmed_by === null) c.unconfirmed += 1;
    termCounts.set(t.contract_id, c);
  }
  const list = contracts ?? [];

  return (
    <div className="flex flex-col gap-8">
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="eyebrow">
            {list.length} {list.length === 1 ? "contract" : "contracts"} on file
          </p>
          <h1 className="text-5xl">Contracts</h1>
        </div>
        <Button asChild className="group h-10 px-5">
          <Link href="/contracts/new">
            Upload contract
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              +
            </span>
          </Link>
        </Button>
      </div>
      {error ? (
        <Alert variant="destructive" className="rise border-stop/30 bg-stop-soft text-stop">
          {error}
        </Alert>
      ) : null}
      {list.length === 0 ? (
        <div className="grain rise relative flex flex-col items-center gap-4 overflow-hidden rounded-xl border border-dashed border-sand bg-card px-6 py-16 text-center">
          <SandGlass className="h-24 text-foreground" cycle={6} />
          <p className="font-display font-semibold text-2xl">No contracts yet.</p>
          <p className="text-sm text-muted-foreground">Upload a signed PDF to start tracking its usage rights.</p>
        </div>
      ) : (
        <div className="rise overflow-hidden rounded-lg border bg-card" style={{ "--i": 1 } as React.CSSProperties}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <TableHead className="hidden sm:table-cell">Creator</TableHead>
                <TableHead>Review</TableHead>
                <TableHead className="hidden md:table-cell">Uploaded</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((c, i) => {
                const counts = termCounts.get(c.id) ?? { total: 0, unconfirmed: 0 };
                const status = reviewStatus(c.extraction_status, counts.total, counts.unconfirmed);
                return (
                  <TableRow key={c.id} className="rise group" style={{ "--i": Math.min(i + 2, 14) } as React.CSSProperties}>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden
                          className="grid h-6 w-5 place-items-center rounded-[3px] bg-rose-soft font-mono text-[0.5rem] font-medium text-rose"
                        >
                          PDF
                        </span>
                        {c.file_name}
                      </span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{(c.creator_id && creatorName.get(c.creator_id)) || "–"}</TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
                          TONE[status.tone],
                        )}
                      >
                        {status.label}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
                      {formatDate(c.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/contracts/${c.id}/review`}
                        className="inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap text-iris"
                      >
                        {counts.unconfirmed > 0 ? "Review" : "Open"}
                        <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-1">
                          →
                        </span>
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
