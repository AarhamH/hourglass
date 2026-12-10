import { AdsScreen } from "@/components/screens/ads-screen";
import { loadAds } from "@/lib/data/ads";
import { getSession } from "@/lib/session";
import { autoLinkByHandle, pasteAds } from "./actions";

export default async function AdsPage() {
  const session = await getSession();
  const ads = await loadAds(session, new Date().toISOString().slice(0, 10));
  return <AdsScreen ads={ads} pasteAction={pasteAds} autoLinkAction={autoLinkByHandle} />;
}
