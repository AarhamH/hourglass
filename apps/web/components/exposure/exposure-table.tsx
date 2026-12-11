import Link from "next/link";
import { formatUsd } from "@hourglass/core";
import { stagger } from "@/components/common/motion";
import { Pill } from "@/components/common/pill";
import { FeeForm } from "@/components/exposure/fee-form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/dashboard/format";
import type { ExposureRow } from "@/lib/data/exposure";
import type { FeeActionState } from "@/lib/exposure/fees";
import type { FormStateAction } from "@/lib/forms";
import { routes } from "@/lib/routes";

export type ExposureTableProps = {
  items: ExposureRow[];
  saveTermFees: FormStateAction<FeeActionState>;
};

/** Every lapsed asset still in a running ad, largest bill first, with the fix one click away. */
export function ExposureTable({ items, saveTermFees }: ExposureTableProps) {
  return (
    <div className="rise overflow-hidden surface" style={stagger(2)}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Asset</TableHead>
            <TableHead className="hidden md:table-cell">Running in</TableHead>
            <TableHead>Lapsed</TableHead>
            <TableHead className="hidden sm:table-cell">Fee</TableHead>
            <TableHead className="text-right">Owed so far</TableHead>
            <TableHead className="text-right">Next step</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, i) => (
            <TableRow
              key={`${item.termId}:${item.assetId}`}
              className="rise align-top"
              style={stagger(Math.min(i + 3, 14))}
            >
              <TableCell>
                <p className="font-medium">{item.assetName}</p>
                <p className="text-xs text-muted-foreground">{item.creatorName ?? "Unknown creator"}</p>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <ul className="flex flex-col gap-0.5">
                  {item.ads.map((ad) => (
                    <li key={ad.id}>
                      <Link href={routes.adDetail(ad.id)} className="text-sm text-iris">
                        {ad.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </TableCell>
              <TableCell>
                <p className="tabular-nums">{item.daysOverrun}d ago</p>
                <p className="text-xs text-muted-foreground">{formatDate(item.endDate)}</p>
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <details className="group">
                  <summary className="cursor-pointer list-none text-sm tabular-nums">
                    {formatUsd(item.baseFeeCents)} × {item.monthlyRatePercent}%/mo{" "}
                    {item.estimated ? (
                      <Pill tone="warn" title="No fee recorded for this term, so the org default is used.">
                        est.
                      </Pill>
                    ) : null}
                    <span className="ml-1 text-xs text-iris group-open:hidden">Edit</span>
                  </summary>
                  <div className="mt-3">
                    <FeeForm
                      action={saveTermFees}
                      termId={item.termId}
                      baseFeeCents={item.baseFeeCents}
                      monthlyRatePercent={item.monthlyRatePercent}
                      submitLabel="Save fee"
                    />
                  </div>
                </details>
              </TableCell>
              <TableCell className="text-right">
                <p className="font-display text-lg font-semibold text-stop tabular-nums">
                  {formatUsd(item.accruedCents)}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">+{formatUsd(item.dailyCents)}/day</p>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex flex-col items-end gap-1 text-sm">
                  <Link href={routes.renewal(item.termId)} className="font-medium text-iris">
                    Renew
                  </Link>
                  {item.ads[0] ? (
                    <Link href={routes.adDetail(item.ads[0].id)} className="text-muted-foreground">
                      View ad
                    </Link>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
