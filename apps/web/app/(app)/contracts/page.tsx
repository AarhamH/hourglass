import { ContractsScreen } from "@/components/screens/contracts-screen";
import { listContracts } from "@/lib/data/contracts";
import { getSession } from "@/lib/session";

export default async function ContractsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, session] = await Promise.all([searchParams, getSession()]);
  const contracts = await listContracts(session);
  return <ContractsScreen contracts={contracts} error={error} />;
}
