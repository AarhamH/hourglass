import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { RenewalDraftForm } from "@/components/renewals/renewal-draft-form";
import { buttonVariants } from "@/components/ui/button";
import type { RenewalContext } from "@/lib/data/renewal";
import { defaultNewStart } from "@/lib/renewals/draft";
import { routes } from "@/lib/routes";
import { Crown } from "lucide-react";

export type RenewalBodyProps = {
  context: RenewalContext;
  allowed: boolean;
  today: string;
};

export const RENEWAL_DESCRIPTION = "Draft a renewal email priced at base fee × usage % × months.";

export function renewalTitle(context: RenewalContext): string {
  return `Renew ${context.assetName}`;
}

export function renewalEyebrow(context: RenewalContext): string {
  return `${context.creatorName}${context.creatorHandle ? ` · ${context.creatorHandle}` : ""}`;
}

/** The renewal draft form, or an upgrade prompt on plans without renewals. Shared by the page and the dialog. */
export function RenewalBody({ context, allowed, today }: RenewalBodyProps) {
  if (!allowed) {
    return (
      <EmptyState
        title="Renewals are on Growth and Agency"
        description="Upgrade your plan to draft renewal emails with one click."
        action={
          <Link href={routes.settings} className={buttonVariants()}>
            <Crown aria-hidden />
            See plans
          </Link>
        }
      />
    );
  }
  return (
    <RenewalDraftForm
      fixed={{
        creatorName: context.creatorName,
        assetName: context.assetName,
        usageType: context.usageType,
        channels: context.channels,
        newStart: defaultNewStart(context.endDate, today),
        orgName: context.orgName,
      }}
      creatorEmail={context.creatorEmail}
      feeBasis={context.feeBasis}
    />
  );
}
