"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SandGlass } from "@/components/brand/sandglass";
import { DuskScene, EventStack, trackParallax } from "@/components/brand/dusk-scene";
import { stagger } from "@/components/common/motion";
import { routes } from "@/lib/routes";

/** Full-bleed dusk hero for the landing page. The front dune melts into the page background. */
export function LandingHero() {
  return (
    <section
      onPointerMove={trackParallax}
      className="relative isolate flex min-h-[max(100svh,760px)] flex-col overflow-hidden text-white"
    >
      <DuskScene
        stars={70}
        seed={7331}
        shooting
        parallax={1}
        sunClassName="bottom-[8%] -right-40 size-[18rem] opacity-70 lg:bottom-[14%] lg:right-[10%] lg:size-[30rem] lg:opacity-100"
        frontDune="#f2f0f5"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <nav className="flex items-center gap-6 text-sm">
          <a href="#how" className="text-white/75 transition-colors hover:text-white">
            How it works
          </a>
          <Link
            href={routes.login}
            className="rounded-md border border-white/20 bg-white/10 px-3 py-1.5 font-medium backdrop-blur-md transition-colors hover:bg-white/20"
          >
            Sign in
          </Link>
        </nav>
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 pt-6 pb-48 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-7">
          <p className="rise text-sm text-white/70" style={stagger(1)}>
            Usage-rights tracking for creator marketing teams
          </p>
          <h1 className="rise text-5xl leading-[1.02] md:text-7xl" style={stagger(2)}>
            Know the day an ad&rsquo;s rights{" "}
            <span className="relative inline-block whitespace-nowrap text-[#ffd59a]">
              run out.
              <svg
                aria-hidden
                viewBox="0 0 200 14"
                preserveAspectRatio="none"
                className="absolute -bottom-2 left-0 h-3 w-full text-[#f0a77c]"
              >
                <path
                  d="M2 9C40 3 80 3 110 7S170 12 198 4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="draw-in"
                  style={{ "--len": 210 }}
                />
              </svg>
            </span>
          </h1>
          <p className="max-w-md rise text-lg leading-relaxed text-white/75" style={stagger(3)}>
            Hourglass reads your creator contracts, keeps every usage term on record, and warns you before a paid ad
            outlives its licence.
          </p>
          <div className="flex rise flex-wrap items-center gap-4" style={stagger(4)}>
            <Link
              href={routes.login}
              className="group inline-flex h-12 items-center gap-2 rounded-md bg-white px-6 text-sm font-semibold text-[#2a2350] shadow-[0_12px_30px_-12px_rgb(0_0_0/0.6)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              Open your ledger
              <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-1">
                →
              </span>
            </Link>
            <a
              href="#how"
              className="inline-flex h-12 items-center px-2 text-sm text-white/80 underline-offset-4 hover:text-white hover:underline"
            >
              See how it works
            </a>
          </div>
        </div>

        <div className="relative hidden rise items-center justify-center gap-6 lg:flex" style={stagger(3)}>
          <div className="relative">
            <div
              aria-hidden
              className="absolute -inset-14 rounded-full bg-[radial-gradient(circle,rgb(255_200_140/0.3),transparent_65%)]"
            />
            <SandGlass
              className="relative h-80 text-[#f4ecff] drop-shadow-[0_16px_36px_rgb(0_0_0/0.4)]"
              cycle={9}
              grains={18}
              highlight
            />
          </div>
          <EventStack className="-ml-6 self-end" />
        </div>
      </div>
    </section>
  );
}
