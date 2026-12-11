import { CircleDollarSign, FileText, LayoutDashboard, type LucideIcon, Megaphone, Settings2 } from "lucide-react";

/** One icon per app section, shared by the nav and the page headers so they always match. */
export const SECTION_ICONS = {
  dashboard: LayoutDashboard,
  contracts: FileText,
  ads: Megaphone,
  exposure: CircleDollarSign,
  settings: Settings2,
} as const satisfies Record<string, LucideIcon>;
