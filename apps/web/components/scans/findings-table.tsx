import { adLibraryUrl, type ScanFinding } from "@hourglass/core";
import { stagger } from "@/components/common/motion";
import { VerdictPill } from "@/components/scans/verdict-pill";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/dashboard/format";

function evidence(f: ScanFinding): string {
  if (f.verdict === "claimable" && f.rightsEndDate && f.daysPastEnd !== null) {
    return `Live ${f.daysPastEnd} ${f.daysPastEnd === 1 ? "day" : "days"} after rights ended on ${formatDate(f.rightsEndDate)}`;
  }
  if (f.verdict === "no_rights") {
    return f.partnerHandle
      ? `Partnership with @${f.partnerHandle.replace(/^@/, "")}, no contract on file`
      : "Partnership ad, no contract on file";
  }
  if (f.rightsEndDate) return `Rights end ${formatDate(f.rightsEndDate)}`;
  return f.verdict === "covered" ? "Open-ended rights on file" : "–";
}

/** One row per public ad: what a creator sees (ID, start date, partner) and what the ledger says. */
export function FindingsTable({ findings }: { findings: ScanFinding[] }) {
  return (
    <div className="rise overflow-hidden surface" style={stagger(2)}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Library ID</TableHead>
            <TableHead className="hidden sm:table-cell">Partner</TableHead>
            <TableHead className="hidden md:table-cell">Running since</TableHead>
            <TableHead>Finding</TableHead>
            <TableHead className="hidden lg:table-cell">Evidence</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {findings.map((f) => (
            <TableRow key={f.adId}>
              <TableCell>
                <a
                  href={adLibraryUrl(f.adId)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs text-iris tabular-nums"
                >
                  {f.adId}
                </a>
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                {f.partnerHandle ? `@${f.partnerHandle.replace(/^@/, "")}` : "–"}
              </TableCell>
              <TableCell className="hidden tabular-nums md:table-cell">
                {f.startedRunning ? (
                  <>
                    {formatDate(f.startedRunning)}
                    {f.daysRunning !== null ? (
                      <span className="text-xs text-muted-foreground"> · {f.daysRunning}d</span>
                    ) : null}
                  </>
                ) : (
                  "–"
                )}
              </TableCell>
              <TableCell>
                <VerdictPill verdict={f.verdict} />
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{evidence(f)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
