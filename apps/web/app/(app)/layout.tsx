import Link from "next/link";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";
import { Logo } from "@/components/brand/logo";
import { NavLink } from "@/components/brand/nav-link";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { email } = await getCurrentOrg(supabase);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-5 sm:gap-10">
            <Link href="/dashboard" aria-label="Hourglass dashboard" className="shrink-0">
              <Logo wordmarkClassName="hidden sm:inline" />
            </Link>
            <nav className="flex gap-4 text-sm sm:gap-6">
              <NavLink href="/dashboard">Dashboard</NavLink>
              <NavLink href="/contracts">Contracts</NavLink>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-sm sm:gap-3">
            <span className="hidden text-muted-foreground md:inline">{email}</span>
            <span
              aria-hidden
              title={email}
              className="grid size-8 place-items-center rounded-full bg-iris text-sm font-semibold text-primary-foreground uppercase"
            >
              {email.slice(0, 1)}
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                aria-label="Sign out"
                className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <LogOut className="size-4 sm:hidden" aria-hidden />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
