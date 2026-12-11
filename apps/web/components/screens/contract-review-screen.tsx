import { PageHeader } from "@/components/common/page-header";
import { ExtractionPending } from "@/components/contracts/extraction-pending";
import { ReviewProgress } from "@/components/contracts/review-progress";
import { TermReviewForm } from "@/components/contracts/term-review-form";
import { LegalNotice } from "@/components/legal-notice";
import { Button } from "@/components/ui/button";
import { TERM_FIELDS } from "@/lib/contracts/term-form";
import type { ContractReview } from "@/lib/data/contracts";
import type { FormAction } from "@/lib/forms";
import { CheckCheck, ClipboardCheck } from "lucide-react";

export type ContractReviewScreenProps = {
  review: ContractReview;
  confirmTermAction: FormAction;
  confirmAllAction: FormAction;
};

function subtitle({ contract, creator }: ContractReview): string {
  if (!creator) return contract.file_name;
  return `${contract.file_name} · ${creator.name}${creator.handle ? ` ${creator.handle}` : ""}`;
}

export function ContractReviewScreen({ review, confirmTermAction, confirmAllAction }: ContractReviewScreenProps) {
  const { contract, assets, terms, unconfirmedCount } = review;
  if (contract.extraction_status === "pending") {
    return (
      <div className="flex flex-col gap-6">
        <LegalNotice />
        <PageHeader title="Review terms" icon={<ClipboardCheck />} description={subtitle(review)} />
        <ExtractionPending />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <LegalNotice />
      <PageHeader
        title="Review terms"
        icon={<ClipboardCheck />}
        description={subtitle(review)}
        actions={
          unconfirmedCount > 0 ? (
            <form action={confirmAllAction}>
              <input type="hidden" name={TERM_FIELDS.contractId} value={contract.id} />
              <Button type="submit" variant="outline">
                <CheckCheck aria-hidden />
                Confirm all unchanged ({unconfirmedCount})
              </Button>
            </form>
          ) : null
        }
      />
      <ReviewProgress total={terms.length} confirmed={terms.length - unconfirmedCount} />
      {terms.map((term, i) => (
        <TermReviewForm
          key={term.id}
          index={i}
          total={terms.length}
          term={term}
          assets={assets}
          action={confirmTermAction}
        />
      ))}
    </div>
  );
}
