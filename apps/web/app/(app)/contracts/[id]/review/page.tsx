import { notFound } from "next/navigation";
import { ContractReviewScreen } from "@/components/screens/contract-review-screen";
import { loadContractReview } from "@/lib/data/contracts";
import { getSession } from "@/lib/session";
import { confirmAllUnchangedAction, confirmTermAction } from "./actions";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, getSession()]);
  const review = await loadContractReview(session, id);
  if (!review) notFound();
  return (
    <ContractReviewScreen
      review={review}
      confirmTermAction={confirmTermAction}
      confirmAllAction={confirmAllUnchangedAction}
    />
  );
}
