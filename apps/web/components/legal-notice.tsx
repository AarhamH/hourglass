export function LegalNotice() {
  return (
    <p role="note" className="flex rise items-center gap-2 text-sm text-muted-foreground">
      <span aria-hidden className="inline-block size-1.5 rounded-full bg-sand" />
      Not legal advice. Check every term against the signed contract.
    </p>
  );
}
