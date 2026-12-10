import { notFound } from "next/navigation";
import { AdDetailScreen } from "@/components/screens/ad-detail-screen";
import { loadAdDetail } from "@/lib/data/ad-detail";
import { getSession } from "@/lib/session";
import { linkAsset, setAdStatus, unlinkAsset } from "./actions";

export default async function AdDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, getSession()]);
  const detail = await loadAdDetail(session, id, new Date().toISOString().slice(0, 10));
  if (!detail) notFound();
  return (
    <AdDetailScreen detail={detail} linkAction={linkAsset} unlinkAction={unlinkAsset} statusAction={setAdStatus} />
  );
}
