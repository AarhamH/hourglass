import { uploadContract } from "@/app/(app)/contracts/actions";
import { NewContractDialogScreen } from "@/components/screens/new-contract-dialog-screen";

/** `/contracts/new` opened from inside the app, shown as a dialog over the current page. */
export default function NewContractDialogPage() {
  return <NewContractDialogScreen uploadAction={uploadContract} />;
}
