import { NextSteps } from "@/components/contracts/next-steps";
import { UploadForm } from "@/components/contracts/upload-form";
import { RouteDialog } from "@/components/common/route-dialog";
import { NEW_CONTRACT_DESCRIPTION, NEW_CONTRACT_TITLE } from "@/components/screens/new-contract-screen";
import type { FormAction } from "@/lib/forms";
import { routes } from "@/lib/routes";

/** Contract upload opened from inside the app, shown as a dialog over the current page. */
export function NewContractDialogScreen({ uploadAction }: { uploadAction: FormAction }) {
  return (
    <RouteDialog path={routes.newContract} size="lg" title={NEW_CONTRACT_TITLE} description={NEW_CONTRACT_DESCRIPTION}>
      <UploadForm action={uploadAction} />
      <NextSteps compact />
    </RouteDialog>
  );
}
