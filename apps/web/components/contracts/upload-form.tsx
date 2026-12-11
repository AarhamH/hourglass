"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { SandGlass } from "@/components/brand/sandglass";
import { FileBadge } from "@/components/common/file-badge";
import { stagger } from "@/components/common/motion";
import { CONTRACT_FILE_FIELD, MAX_CONTRACT_BYTES } from "@/lib/contracts/validate-upload";
import type { FormAction } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { ScanText } from "lucide-react";

const MAX_MB = MAX_CONTRACT_BYTES / 1024 / 1024;

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function Fields() {
  const { pending } = useFormStatus();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  function onDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (!dropped || !input.current) return;
    const dt = new DataTransfer();
    dt.items.add(dropped);
    input.current.files = dt.files;
    setFile(dropped);
  }

  if (pending) {
    return (
      <div
        role="status"
        className="grain relative flex flex-col items-center gap-4 overflow-hidden rounded-xl bg-night px-6 py-14 text-center text-night-foreground"
      >
        <SandGlass className="h-28" cycle={3.5} />
        <p className="font-display text-2xl font-semibold">Reading the contract…</p>
        <p className="max-w-xs text-sm text-night-foreground/60">
          Pulling out usage, channels and dates. This usually takes a few seconds.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* The input lives outside both states so the chosen file is always submitted. */}
      <input
        ref={input}
        id={CONTRACT_FILE_FIELD}
        name={CONTRACT_FILE_FIELD}
        type="file"
        accept=".pdf,application/pdf"
        required
        className="sr-only"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      {file ? (
        <div className="flex items-center gap-4 surface px-5 py-4">
          <FileBadge size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{file.name}</p>
            <p className="text-sm text-muted-foreground">{formatSize(file.size)}</p>
          </div>
          <label
            htmlFor={CONTRACT_FILE_FIELD}
            className="cursor-pointer rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            Replace
          </label>
          <button
            type="button"
            onClick={() => {
              if (input.current) input.current.value = "";
              setFile(null);
            }}
            className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            Remove
          </button>
        </div>
      ) : (
        <label
          htmlFor={CONTRACT_FILE_FIELD}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "group relative flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-16 text-center transition-colors duration-200",
            dragging ? "border-iris bg-iris-soft" : "border-input bg-card hover:border-iris/50",
          )}
        >
          <FileBadge
            size="lg"
            className={cn(
              "transition-transform duration-300",
              dragging ? "-translate-y-1 rotate-[-6deg]" : "group-hover:-translate-y-0.5",
            )}
          />
          <span className="font-display text-xl font-semibold">
            {dragging ? "Drop to upload" : "Drop the signed contract here"}
          </span>
          <span className="text-sm text-muted-foreground">
            or <span className="text-iris underline underline-offset-4">choose a file</span> · PDF up to {MAX_MB} MB
          </span>
        </label>
      )}
      <Button type="submit" disabled={!file} className="h-11 w-full">
        <ScanText aria-hidden />
        Upload and extract terms
      </Button>
    </>
  );
}

/** Drag-and-drop PDF picker that submits to `action` and shows progress while it runs. */
export function UploadForm({ action }: { action: FormAction }) {
  return (
    <form action={action} className="flex rise flex-col gap-4" style={stagger(1)}>
      <Fields />
    </form>
  );
}
