"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadContract } from "@/app/(app)/contracts/actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Uploading and extracting..." : "Upload"}
    </Button>
  );
}

export function UploadForm() {
  return (
    <form action={uploadContract} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="file">Contract PDF</Label>
        <Input id="file" name="file" type="file" accept=".pdf,application/pdf" required />
      </div>
      <Submit />
    </form>
  );
}
