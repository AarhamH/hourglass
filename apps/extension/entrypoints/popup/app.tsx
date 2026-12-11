import { useCallback, useEffect, useState } from "react";
import { PopupView } from "../../components/popup-view";
import { APP_URL } from "../../lib/config";
import { checkConnection, type Connection } from "../../lib/connection";
import { getSettings, setSettings, type Settings } from "../../lib/settings";
import { createHttpStatusClient } from "../../lib/status/client";

export function App() {
  const [settings, setLocal] = useState<Settings>({ statusBadges: true, adAge: true });
  const [connection, setConnection] = useState<Connection | null>(null);

  useEffect(() => {
    void getSettings().then(setLocal);
    void checkConnection(createHttpStatusClient()).then(setConnection);
  }, []);

  const onToggle = useCallback((key: keyof Settings, value: boolean) => {
    void setSettings({ [key]: value }).then(setLocal);
  }, []);

  const onOpen = useCallback((url: string) => {
    void browser.tabs.create({ url });
  }, []);

  return <PopupView connection={connection} settings={settings} onToggle={onToggle} onOpen={onOpen} appUrl={APP_URL} />;
}
