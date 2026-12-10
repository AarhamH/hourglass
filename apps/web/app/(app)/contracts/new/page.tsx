import { UploadForm } from "@/components/contracts/upload-form";

const NEXT = [
  { title: "We read the PDF", body: "Usage type, channels, dates and exclusivity come out as drafts, each pinned to the sentence it came from." },
  { title: "You check each term", body: "Compare every draft against its quote and fix anything that's off. Nothing counts until you confirm it." },
  { title: "It joins your timeline", body: "Confirmed terms show up on the dashboard, with email alerts at 30, 14 and 3 days before they end." },
];

export default function NewContractPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="rise space-y-2">
        <h1 className="text-5xl">Upload contract</h1>
        <p className="max-w-md text-muted-foreground">One signed creator agreement at a time.</p>
      </div>
      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <UploadForm />
        <aside className="rise space-y-5 lg:border-l lg:pl-10" style={{ "--i": 2 } as React.CSSProperties}>
          <h2 className="text-base">What happens next</h2>
          <ol className="space-y-5">
            {NEXT.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-iris-soft font-mono text-xs text-iris">
                  {i + 1}
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
