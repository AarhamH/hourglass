import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "@/lib/routes";

const nav = vi.hoisted(() => ({ pathname: "/", back: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ back: nav.back }),
}));

// Radix portals render nothing outside a browser, so stand in plain elements and keep the
// `onOpenChange` handler RouteDialog passes, to drive closing by hand.
const dialog = vi.hoisted(() => ({ onOpenChange: undefined as ((open: boolean) => void) | undefined }));

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, onOpenChange }: { children: ReactNode; onOpenChange?: (open: boolean) => void }) => {
    dialog.onOpenChange = onOpenChange;
    return <div data-dialog>{children}</div>;
  },
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
}));

const { RouteDialog } = await import("./route-dialog");

const RENEWAL_PATH = routes.renewal("term-1");

function renewalDialog(): string {
  return renderToStaticMarkup(
    <RouteDialog path={RENEWAL_PATH} title="Renew Summer Launch Reel">
      draft form
    </RouteDialog>,
  );
}

describe("RouteDialog", () => {
  beforeEach(() => {
    nav.back.mockReset();
    dialog.onOpenChange = undefined;
  });

  it("shows while the URL is its own path", () => {
    nav.pathname = RENEWAL_PATH;
    const html = renewalDialog();
    expect(html).toContain("data-dialog");
    expect(html).toContain("Renew Summer Launch Reel");
  });

  // Regression: the @modal slot keeps its last content after a soft navigation away (e.g. "See plans"
  // inside the renewal dialog). Opening and closing the upload dialog on /contracts then went back to
  // that stale renewal, which reappeared over the contracts page and trapped the user.
  it("renders nothing when restored on another page", () => {
    for (const pathname of [routes.contracts, routes.settings, routes.dashboard, routes.newContract]) {
      nav.pathname = pathname;
      expect(renewalDialog()).toBe("");
    }
  });

  it("does not match a different renewal", () => {
    nav.pathname = routes.renewal("term-2");
    expect(renewalDialog()).toBe("");
  });

  it("goes back once when closed, and not when opened", () => {
    nav.pathname = RENEWAL_PATH;
    renewalDialog();
    dialog.onOpenChange?.(true);
    expect(nav.back).not.toHaveBeenCalled();
    dialog.onOpenChange?.(false);
    expect(nav.back).toHaveBeenCalledTimes(1);
  });
});
