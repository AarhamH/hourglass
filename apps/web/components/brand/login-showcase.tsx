"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SandGlass } from "@/components/brand/sandglass";
import { DuskScene, EventStack, trackParallax } from "@/components/brand/dusk-scene";

/** Left panel of the sign-in page: a dusk scene with the hourglass at its centre. */
export function LoginShowcase() {
  return (
    <aside
      onPointerMove={trackParallax}
      className="relative hidden overflow-hidden text-white lg:flex lg:flex-col lg:justify-between lg:p-12"
    >
      <DuskScene sky="night" sun={false} dunes={false} stars={60} seed={4242} parallax={0.8} />

      <Link href="/" className="relative z-10 w-fit">
        <Logo />
      </Link>

      <div className="relative z-10 flex items-center justify-center gap-10">
        <div className="relative">
          <div
            aria-hidden
            className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgb(169_176_242/0.16),transparent_65%)]"
          />
          <SandGlass
            className="relative h-72 text-[#f4ecff] drop-shadow-[0_12px_30px_rgb(0_0_0/0.35)]"
            cycle={9}
            grains={14}
            highlight
          />
        </div>
        <EventStack />
      </div>

      <blockquote className="relative z-10 max-w-md space-y-3">
        <p className="font-display text-4xl leading-[1.05] font-semibold tracking-tight">
          Every licence has a <span className="whitespace-nowrap text-[#ffd59a]">last day.</span>
        </p>
        <p className="text-sm text-white/70">Hourglass makes sure it&rsquo;s never a surprise.</p>
      </blockquote>
    </aside>
  );
}
