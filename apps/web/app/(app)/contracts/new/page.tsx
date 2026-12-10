import { UploadForm } from "@/components/contracts/upload-form";

export default function NewContractPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Upload contract</h1>
      <UploadForm />
    </div>
  );
}
