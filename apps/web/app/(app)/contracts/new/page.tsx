import { NewContractScreen } from "@/components/screens/new-contract-screen";
import { uploadContract } from "../actions";

export default function NewContractPage() {
  return <NewContractScreen uploadAction={uploadContract} />;
}
