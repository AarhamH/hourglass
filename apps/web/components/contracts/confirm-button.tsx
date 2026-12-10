"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { HourglassMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

export function ConfirmButton({ confirmed }: { confirmed: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className={cn("min-w-36", pending && "shimmer")}>
      {pending ? (
        <>
          <HourglassMark className="size-4 animate-spin [animation-duration:1.6s]" /> Saving…
        </>
      ) : confirmed ? (
        "Save and re-confirm"
      ) : (
        "Confirm term"
      )}
    </Button>
  );
}
