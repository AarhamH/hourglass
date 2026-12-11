import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { NavLink } from "@/components/brand/nav-link";
import { routes } from "@/lib/routes";
import { SECTION_ICONS } from "@/components/common/section-icons";

const NAV = [
  { href: routes.dashboard, label: "Dashboard", icon: SECTION_ICONS.dashboard },
  { href: routes.contracts, label: "Contracts", icon: SECTION_ICONS.contracts },
  { href: routes.ads, label: "Ads", icon: SECTION_ICONS.ads },
  { href: routes.exposure, label: "Exposure", icon: SECTION_ICONS.exposure },
  { href: routes.settings, label: "Settings", icon: SECTION_ICONS.settings },
] as const;

/** Sticky top bar for signed-in pages: logo, primary nav, account and sign-out. */
export function AppHeader({ email }: { email: string }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-5 sm:gap-10">
          <Link href={routes.dashboard} aria-label="Hourglass dashboard" className="shrink-0">
            <Logo wordmarkClassName="hidden sm:inline" />
          </Link>
          <nav className="flex gap-4 text-sm sm:gap-6">
            {NAV.map((item) => (
              <NavLink key={item.href} href={item.href} icon={<item.icon />}>
                <span className="sr-only sm:not-sr-only">{item.label}</span>
              </NavLink>
            ))}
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
          <form action={routes.signOut} method="post">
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
  );
}
