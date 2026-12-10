import Link from "next/link";
import { stagger } from "@/components/common/motion";
import { AdRightsBadge } from "@/components/ads/ad-rights-badge";
import { Pill } from "@/components/common/pill";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AdListItem } from "@/lib/data/ads";
import { routes } from "@/lib/routes";

/** Tracked ads, newest first. Each row opens the ad's detail page. */
export function AdsTable({ ads }: { ads: AdListItem[] }) {
  return (
    <div className="rise overflow-hidden rounded-lg border bg-card" style={stagger(1)}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Ad ID</TableHead>
            <TableHead className="hidden md:table-cell">Creative ID</TableHead>
            <TableHead className="hidden sm:table-cell">Handle</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Rights</TableHead>
            <TableHead className="text-right">Links</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ads.map((ad, i) => (
            <TableRow key={ad.id} className="rise" style={stagger(Math.min(i + 2, 14))}>
              <TableCell className="font-medium">
                <Link href={routes.adDetail(ad.id)} className="text-iris">
                  {ad.name ?? "Untitled ad"}
                </Link>
              </TableCell>
              <TableCell className="font-mono text-xs tabular-nums">{ad.ad_id}</TableCell>
              <TableCell className="hidden font-mono text-xs tabular-nums md:table-cell">
                {ad.creative_id ?? "–"}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                {ad.partnership_handle ? `@${ad.partnership_handle}` : "–"}
              </TableCell>
              <TableCell>
                <Pill tone="muted">{ad.status}</Pill>
              </TableCell>
              <TableCell>
                <AdRightsBadge status={ad.rightsStatus} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{ad.linkCount}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
