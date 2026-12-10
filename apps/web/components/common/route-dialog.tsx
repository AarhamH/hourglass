"use client";

import { type ReactNode, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const WIDTHS = { md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" } as const;

/**
 * A route rendered as a dialog over the page it was opened from (an intercepted route in the
 * `@modal` slot). Closing it goes back in history, so the URL and the page underneath stay in sync.
 *
 * A soft navigation elsewhere (a link inside the dialog, or the upload redirecting to review) keeps
 * the slot's last content mounted, so the dialog hides itself once the path moves on. (A catch-all
 * route in the slot would also clear it, but it makes the `(app)` layout match public URLs like /login.)
 */
export function RouteDialog({
  title,
  description,
  size = "md",
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  size?: keyof typeof WIDTHS;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [openedAt] = useState(pathname);
  if (pathname !== openedAt) return null;
  return (
    <Dialog defaultOpen onOpenChange={(open) => !open && router.back()}>
      <DialogContent className={WIDTHS[size]}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
