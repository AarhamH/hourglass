import { notFound } from "next/navigation";
import { CreatorScanScreen } from "@/components/screens/creator-scan-screen";
import { loadCreatorScan } from "@/lib/data/creator-scan";
import { getSession } from "@/lib/session";

export default async function CreatorScanPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, getSession()]);
  const report = await loadCreatorScan(session, id);
  if (!report) notFound();
  return <CreatorScanScreen report={report} />;
}
