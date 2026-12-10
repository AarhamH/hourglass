import { SettingsScreen, type CheckoutNotice } from "@/components/screens/settings-screen";
import { loadSettings } from "@/lib/data/settings";
import { getSession } from "@/lib/session";
import { openPortal, saveSlackWebhook, startCheckout } from "./actions";

const NOTICES: readonly CheckoutNotice[] = ["success", "cancel"];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const [{ checkout }, session] = await Promise.all([searchParams, getSession()]);
  const settings = await loadSettings(session);
  const notice = NOTICES.find((n) => n === checkout) ?? null;
  return (
    <SettingsScreen
      settings={settings}
      notice={notice}
      checkoutAction={startCheckout}
      portalAction={openPortal}
      slackAction={saveSlackWebhook}
    />
  );
}
