import { RouteDialog } from "@/components/common/route-dialog";
import {
  RENEWAL_DESCRIPTION,
  RenewalBody,
  type RenewalBodyProps,
  renewalEyebrow,
  renewalTitle,
} from "@/components/renewals/renewal-body";

/** The renewal draft opened from the dashboard, shown as a dialog over it. */
export function RenewalDialogScreen(props: RenewalBodyProps) {
  return (
    <RouteDialog
      size="lg"
      title={renewalTitle(props.context)}
      description={`${renewalEyebrow(props.context)} · ${RENEWAL_DESCRIPTION}`}
    >
      <RenewalBody {...props} />
    </RouteDialog>
  );
}
