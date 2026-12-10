import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { RenewalDraftForm } from "@/components/renewals/renewal-draft-form";
import { buttonVariants } from "@/components/ui/button";
import type { RenewalContext } from "@/lib/data/renewal";
import { defaultNewStart } from "@/lib/renewals/draft";
import { routes } from "@/lib/routes";

export type RenewalScreenProps = {
  context: RenewalContext;
  allowed: boolean;
  today: string;
};

export function RenewalScreen({ context, allowed, today }: RenewalScreenProps) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={`Renew ${context.assetName}`}
        eyebrow={`${context.creatorName}${context.creatorHandle ? ` · ${context.creatorHandle}` : ""}`}
        description="Draft a renewal email priced at base fee × usage % × months."
      />
      {allowed ? (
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
      ) : (
        <EmptyState
          title="Renewals are on Growth and Agency"
          description="Upgrade your plan to draft renewal emails with one click."
          action={
            <Link href={routes.settings} className={buttonVariants()}>
              See plans
            </Link>
          }
        />
      )}
    </div>
  );
}
