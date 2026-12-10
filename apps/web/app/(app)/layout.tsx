import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { getSession } from "@/lib/session";

/** `modal` is the `@modal` slot: intercepted routes (renewals, contract upload) render there as dialogs. */
export default async function AppLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  const { email } = await getSession();
  return (
    <AppShell email={email}>
      {children}
      {modal}
    </AppShell>
  );
}
