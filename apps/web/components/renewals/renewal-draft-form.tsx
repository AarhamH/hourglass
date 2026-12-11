"use client";

import { useMemo, useState } from "react";
import { formatUsd } from "@hourglass/core";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { composeRenewalDraft, mailtoHref, type RenewalDraft, type RenewalDraftInput } from "@/lib/renewals/draft";
import { Check, Copy, Mail } from "lucide-react";

type Fixed = Omit<RenewalDraftInput, "months" | "baseCents" | "usagePercent">;

export type RenewalDraftFormProps = {
  fixed: Fixed;
  creatorEmail: string | null;
  feeBasis: string | null;
};

type Result = { ok: true; draft: RenewalDraft } | { ok: false; error: string };

function parse(value: string, message: string): number {
  const n = Number(value);
  if (value.trim() === "" || !Number.isFinite(n)) throw new RangeError(message);
  return n;
}

function compute(fixed: Fixed, baseUsd: string, percent: string, months: string): Result {
  try {
    return {
      ok: true,
      draft: composeRenewalDraft({
        ...fixed,
        baseCents: Math.round(parse(baseUsd, "Enter a base fee in USD") * 100),
        usagePercent: parse(percent, "Enter a usage percentage"),
        months: parse(months, "Enter a number of months"),
      }),
    };
  } catch (e) {
    if (e instanceof RangeError) return { ok: false, error: e.message };
    throw e;
  }
}

export function RenewalDraftForm({ fixed, creatorEmail, feeBasis }: RenewalDraftFormProps) {
  const [baseUsd, setBaseUsd] = useState("");
  const [percent, setPercent] = useState("100");
  const [months, setMonths] = useState("3");
  const [copied, setCopied] = useState(false);
  const result = useMemo(() => compute(fixed, baseUsd, percent, months), [fixed, baseUsd, percent, months]);

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col gap-6">
      {feeBasis ? <p className="text-sm text-muted-foreground">Original fee basis: {feeBasis}</p> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField htmlFor="baseUsd" label="Base fee (USD)">
          <Input
            id="baseUsd"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={baseUsd}
            onChange={(e) => setBaseUsd(e.target.value)}
          />
        </FormField>
        <FormField htmlFor="usagePercent" label="Usage %">
          <Input
            id="usagePercent"
            type="number"
            min="0"
            max="100"
            step="any"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
        </FormField>
        <FormField htmlFor="months" label="Months">
          <Input
            id="months"
            type="number"
            min="1"
            step="1"
            value={months}
            onChange={(e) => setMonths(e.target.value)}
          />
        </FormField>
      </div>
      {result.ok ? (
        <section className="flex flex-col gap-3">
          <p className="font-display text-3xl font-semibold">{formatUsd(result.draft.priceCents)}</p>
          <p className="text-sm font-medium">{result.draft.subject}</p>
          <pre className="surface p-4 font-sans text-sm whitespace-pre-wrap">{result.draft.body}</pre>
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={() => void copy(`${result.draft.subject}\n\n${result.draft.body}`)}>
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              {copied ? "Copied" : "Copy email"}
            </Button>
            {creatorEmail ? (
              <Button asChild variant="outline">
                <a href={mailtoHref(creatorEmail, result.draft.subject, result.draft.body)}>
                  <Mail aria-hidden />
                  Open in mail app
                </a>
              </Button>
            ) : (
              <Button variant="outline" disabled title="No email on file for this creator">
                <Mail aria-hidden />
                Open in mail app
              </Button>
            )}
          </div>
        </section>
      ) : (
        <p role="alert" className="text-sm text-stop">
          {result.error}
        </p>
      )}
    </div>
  );
}
