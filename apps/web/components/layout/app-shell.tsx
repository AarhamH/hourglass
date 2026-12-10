import type { ReactNode } from "react";
import { AppHeader } from "./app-header";

/** Page chrome for every signed-in route. */
export function AppShell({ email, children }: { email: string; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <AppHeader email={email} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
