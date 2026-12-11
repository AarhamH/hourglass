import { NextSteps } from "@/components/contracts/next-steps";
import { UploadForm } from "@/components/contracts/upload-form";
import { stagger } from "@/components/common/motion";
import { PageHeader } from "@/components/common/page-header";
import type { FormAction } from "@/lib/forms";
import { Upload } from "lucide-react";

export const NEW_CONTRACT_TITLE = "Upload contract";
export const NEW_CONTRACT_DESCRIPTION = "One signed creator agreement at a time.";

export function NewContractScreen({ uploadAction }: { uploadAction: FormAction }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={NEW_CONTRACT_TITLE} icon={<Upload />} description={NEW_CONTRACT_DESCRIPTION} />
      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <UploadForm action={uploadAction} />
        <aside className="rise space-y-5 lg:border-l lg:pl-10" style={stagger(2)}>
          <h2 className="text-base">What happens next</h2>
          <NextSteps />
        </aside>
      </div>
    </div>
  );
}
