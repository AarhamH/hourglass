import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { NudgeArrow } from "@/components/common/nudge-arrow";
import { PageHeader } from "@/components/common/page-header";
import { ContractsTable } from "@/components/contracts/contracts-table";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ContractListItem } from "@/lib/contracts/contract-list";
import { routes } from "@/lib/routes";

export type ContractsScreenProps = {
  contracts: ContractListItem[];
  /** Message from a failed upload, passed back through the URL. */
  error?: string;
};

export function ContractsScreen({ contracts, error }: ContractsScreenProps) {
  const count = contracts.length;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Contracts"
        eyebrow={`${count} ${count === 1 ? "contract" : "contracts"} on file`}
        actions={
          <Button asChild className="group h-10 px-5">
            <Link href={routes.newContract}>
              Upload contract
              <NudgeArrow className="group-hover:translate-x-0.5">+</NudgeArrow>
            </Link>
          </Button>
        }
      />
      {error ? (
        <Alert variant="destructive" className="rise border-stop/30 bg-stop-soft text-stop">
          {error}
        </Alert>
      ) : null}
      {count === 0 ? (
        <EmptyState title="No contracts yet." description="Upload a signed PDF to start tracking its usage rights." />
      ) : (
        <ContractsTable contracts={contracts} />
      )}
    </div>
  );
}
