"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLink({
  href,
  icon,
  children,
}: {
  href: string;
  /** A rendered icon element (components can't cross the server/client boundary as props). */
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center gap-1.5 py-1 transition-colors duration-200",
        "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-sand after:transition-transform after:duration-300 after:ease-[var(--ease-out-soft)]",
        active
          ? "text-foreground after:scale-x-100"
          : "text-muted-foreground after:scale-x-0 hover:text-foreground hover:after:scale-x-100",
      )}
    >
      {icon ? (
        <span aria-hidden className={cn("transition-colors [&_svg]:size-4", active && "text-iris")}>
          {icon}
        </span>
      ) : null}
      {children}
    </Link>
  );
}
