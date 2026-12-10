import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { getSession } from "@/lib/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { email } = await getSession();
  return <AppShell email={email}>{children}</AppShell>;
}
