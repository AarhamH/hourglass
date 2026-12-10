import Link from "next/link";
import { FileBadge } from "@/components/common/file-badge";
import { stagger } from "@/components/common/motion";
import { NudgeArrow } from "@/components/common/nudge-arrow";
import { Pill } from "@/components/common/pill";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ContractListItem } from "@/lib/contracts/contract-list";
import { formatDate } from "@/lib/dashboard/format";
import { routes } from "@/lib/routes";

/** Uploaded contracts with their review progress, newest first. */
export function ContractsTable({ contracts }: { contracts: ContractListItem[] }) {
  return (
    <div className="rise overflow-hidden rounded-lg border bg-card" style={stagger(1)}>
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
          {contracts.map((c, i) => (
            <TableRow key={c.id} className="rise group" style={stagger(Math.min(i + 2, 14))}>
              <TableCell className="font-medium">
                <span className="inline-flex items-center gap-2">
                  <FileBadge size="sm" />
                  {c.fileName}
                </span>
              </TableCell>
              <TableCell className="hidden sm:table-cell">{c.creatorName ?? "–"}</TableCell>
              <TableCell>
                <Pill tone={c.review.tone}>{c.review.label}</Pill>
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
                {formatDate(c.createdAt)}
              </TableCell>
              <TableCell className="text-right">
                <Link
                  href={routes.contractReview(c.id)}
                  className="inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap text-iris"
                >
                  {c.unconfirmedCount > 0 ? "Review" : "Open"}
                  <NudgeArrow />
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
