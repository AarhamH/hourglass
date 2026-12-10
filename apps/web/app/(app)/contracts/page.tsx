import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Contracts</h1>
        <Button asChild>
          <Link href="/contracts/new">Upload contract</Link>
        </Button>
      </div>
      {error ? <Alert variant="destructive">{error}</Alert> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>File</TableHead>
            <TableHead>Creator</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Uploaded</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {(contracts ?? []).map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.file_name}</TableCell>
              <TableCell>{(c.creator_id && creatorName.get(c.creator_id)) || "-"}</TableCell>
              <TableCell>{c.extraction_status}</TableCell>
              <TableCell>{new Date(c.created_at).toLocaleDateString()}</TableCell>
              <TableCell>
                <Link href={`/contracts/${c.id}/review`} className="underline">
                  Review
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
