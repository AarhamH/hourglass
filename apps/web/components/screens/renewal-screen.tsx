import { PageHeader } from "@/components/common/page-header";
import {
  RENEWAL_DESCRIPTION,
  RenewalBody,
  type RenewalBodyProps,
  renewalEyebrow,
  renewalTitle,
} from "@/components/renewals/renewal-body";
import { RefreshCw } from "lucide-react";

export type RenewalScreenProps = RenewalBodyProps;

export function RenewalScreen(props: RenewalScreenProps) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={renewalTitle(props.context)}
        icon={<RefreshCw />}
        eyebrow={renewalEyebrow(props.context)}
        description={RENEWAL_DESCRIPTION}
      />
      <RenewalBody {...props} />
    </div>
  );
}
