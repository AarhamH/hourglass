import Link from "next/link";
import { LandingHero } from "@/components/brand/landing-hero";
import { Reveal } from "@/components/brand/reveal";
import { DuskScene } from "@/components/brand/dusk-scene";
import { RightsTimeline } from "@/components/dashboard/rights-timeline";
import { SandMeter } from "@/components/dashboard/sand-meter";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { stagger } from "@/components/common/motion";
import { NudgeArrow } from "@/components/common/nudge-arrow";
import { TONE_DOT } from "@/components/common/tone";
import type { RightsStatus } from "@hourglass/core";
import type { TimelineItem } from "@/lib/dashboard/timeline";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

// Demo data. The 30-day "expiring" cut-off is wider than the product's 14 so the preview shows every colour.
function statusFor(days: number): RightsStatus {
  if (days < 0) return "expired";
  return days <= 30 ? "expiring" : "ok";
}

const TIMELINE: TimelineItem[] = (
  [
    ["Spring launch, 30s cut", -3],
    ["Gym bag try-on", 4],
    ["Unboxing, vertical", 12],
    ["Recipe stitch", 27],
    ["Trail test, story set", 44],
    ["Founder Q&A clip", 61],
    ["Holiday gifting reel", 78],
    ["Studio tour", 88],
  ] as const
).map(([label, daysLeft], i) => ({ id: String(i), label, daysLeft, status: statusFor(daysLeft), endDate: null }));

const LEGEND = [
  { label: "Expired", dot: TONE_DOT.stop },
  { label: "Expiring", dot: TONE_DOT.warn },
  { label: "In licence", dot: TONE_DOT.go },
] as const;

const ROWS = [
  { asset: "Spring launch, 30s cut", creator: "Maya Ortiz", handle: "@maya.outdoors", days: -3, share: 0 },
  { asset: "Unboxing, vertical", creator: "Dev Mehta", handle: "@dev.makes", days: 12, share: 0.13 },
  { asset: "Trail test, story set", creator: "Juniper Hale", handle: "@juniper.runs", days: 44, share: 0.52 },
];

const STEPS = [
  {
    n: "01",
    title: "Upload the signed PDF",
    body: "Usage type, channels and dates come out as drafts, each tied to the sentence it came from.",
  },
  {
    n: "02",
    title: "Confirm against the quote",
    body: "Nothing counts until a person checks it. Every confirmation is logged with who and when.",
  },
  {
    n: "03",
    title: "Hear about it first",
    body: "Email alerts at 30, 14 and 3 days, so no paid ad outlives the licence behind it.",
  },
];

/** Public marketing page with a static preview of the dashboard. */
export function LandingScreen() {
  return (
    <div className="min-h-screen">
      <LandingHero />
      <div className="relative z-10 mx-auto -mt-40 max-w-6xl px-6">
        <Reveal>
          <main className="mx-auto max-w-4xl pb-20">
            <figure
              className="rise overflow-hidden rounded-xl border bg-card shadow-[0_1px_2px_rgb(36_34_58/0.05),0_16px_40px_-16px_rgb(36_34_58/0.16),0_48px_80px_-40px_rgb(36_34_58/0.2)]"
              style={stagger(3)}
            >
              <div className="flex items-center justify-between border-b px-5 py-3">
                <span className="text-sm font-medium">Licence end dates</span>
                <span className="hidden items-center gap-3 text-xs text-muted-foreground sm:flex">
                  {LEGEND.map((l) => (
                    <span key={l.label} className="flex items-center gap-1.5">
                      <span className={cn("size-1.5 rounded-full", l.dot)} />
                      {l.label}
                    </span>
                  ))}
                </span>
              </div>
              <div className="px-5 pt-3 pb-4">
                <RightsTimeline items={TIMELINE} />
              </div>
              <ul className="divide-y border-t">
                {ROWS.map((r, i) => (
                  <li
                    key={r.asset}
                    className="grid rise grid-cols-[1fr_auto_auto] items-center gap-5 px-5 py-3.5"
                    style={stagger(5 + i)}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{r.asset}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {r.creator} <span className="text-muted-foreground/70">{r.handle}</span>
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="font-mono text-sm tabular-nums">{r.days < 0 ? `${r.days}` : `${r.days}d`}</span>
                      <SandMeter
                        share={r.share}
                        status={statusFor(r.days)}
                        index={6 + i}
                        className="hidden text-foreground sm:flex"
                      />
                    </div>
                    <StatusBadge status={statusFor(r.days)} />
                  </li>
                ))}
              </ul>
            </figure>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Every licence on one line. Hover a dot to see which ad it is.
            </p>
          </main>
        </Reveal>

        <Reveal>
          <section id="how" className="grid scroll-mt-10 gap-10 border-t py-20 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
            <div className="space-y-4 lg:sticky lg:top-12 lg:self-start">
              <p className="text-sm text-muted-foreground">How it works</p>
              <h2 className="text-4xl leading-tight">From a signed PDF to a date you can trust.</h2>
              <p className="max-w-sm text-muted-foreground">
                Hourglass does the reading. You stay the one who decides what the contract says.
              </p>
            </div>
            <ol className="divide-y border-y">
              {STEPS.map((s) => (
                <li key={s.n} className="grid grid-cols-[3rem_1fr] gap-4 py-7">
                  <span className="font-mono text-sm text-iris">{s.n}</span>
                  <div className="space-y-2">
                    <h3 className="text-xl">{s.title}</h3>
                    <p className="leading-relaxed text-muted-foreground">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>
      </div>
      <Reveal>
        <section className="relative isolate mt-6 overflow-hidden text-white">
          <DuskScene sky="night" sun={false} dunes={false} stars={40} seed={99} parallax={0} />
          <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-24 text-center">
            <p className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
              Stop guessing which ads you can <span className="text-[#ffd59a]">still run.</span>
            </p>
            <p className="max-w-md text-white/75">
              Upload your first contract and see every licence on one timeline in a few minutes.
            </p>
            <Link
              href={routes.login}
              className="group mt-2 inline-flex h-12 items-center gap-2 rounded-md bg-white px-6 text-sm font-semibold text-[#2a2350] transition-transform duration-200 hover:-translate-y-0.5"
            >
              Get started
              <NudgeArrow />
            </Link>
          </div>
        </section>
      </Reveal>
      <div className="mx-auto max-w-6xl px-6">
        <footer className="flex items-center justify-between border-t py-6 text-xs text-muted-foreground">
          <span>Hourglass tracks the terms you confirm. It is not legal advice.</span>
          <span className="font-mono">© {new Date().getFullYear()}</span>
        </footer>
      </div>
    </div>
  );
}
