"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative py-1 transition-colors duration-200",
        "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-sand after:transition-transform after:duration-300 after:ease-[var(--ease-out-soft)]",
        active
          ? "text-foreground after:scale-x-100"
          : "text-muted-foreground after:scale-x-0 hover:text-foreground hover:after:scale-x-100",
      )}
    >
      {children}
    </Link>
  );
}
