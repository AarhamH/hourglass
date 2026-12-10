"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { SandGlass } from "@/components/brand/sandglass";
import { cn } from "@/lib/utils";
import { uploadContract } from "@/app/(app)/contracts/actions";

function formatSize(bytes: number) {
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
    const dropped = e.dataTransfer.files?.[0];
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
        <p className="font-display font-semibold text-2xl">Reading the contract…</p>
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
        id="file"
        name="file"
        type="file"
        accept=".pdf,application/pdf"
        required
        className="sr-only"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      {file ? (
        <div className="flex items-center gap-4 rounded-xl border bg-card px-5 py-4">
          <span
            aria-hidden
            className="grid h-12 w-10 shrink-0 place-items-center rounded-md bg-rose-soft font-mono text-[0.65rem] font-medium text-rose"
          >
            PDF
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{file.name}</p>
            <p className="text-sm text-muted-foreground">{formatSize(file.size)}</p>
          </div>
          <label htmlFor="file" className="cursor-pointer rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">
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
          htmlFor="file"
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
          <span
            aria-hidden
            className={cn(
              "grid h-14 w-11 place-items-center rounded-md bg-rose-soft font-mono text-xs font-medium text-rose transition-transform duration-300",
              dragging ? "-translate-y-1 rotate-[-6deg]" : "group-hover:-translate-y-0.5",
            )}
          >
            PDF
          </span>
          <span className="font-display text-xl font-semibold">{dragging ? "Drop to upload" : "Drop the signed contract here"}</span>
          <span className="text-sm text-muted-foreground">
            or <span className="text-iris underline underline-offset-4">choose a file</span> · PDF up to 20 MB
          </span>
        </label>
      )}
      <Button type="submit" disabled={!file} className="h-11 w-full">
        Upload and extract terms
      </Button>
    </>
  );
}

export function UploadForm() {
  return (
    <form action={uploadContract} className="rise flex flex-col gap-4" style={{ "--i": 1 } as React.CSSProperties}>
      <Fields />
    </form>
  );
}
