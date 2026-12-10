"use client";

import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";

/** Pointer handler that feeds --px/--py (-0.5..0.5) to everything inside for parallax. */
export function trackParallax(e: React.PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
  e.currentTarget.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
}

/**
 * Parallax offset for a background layer. --px/--py run -0.5..0.5, so a layer
 * drifts at most half of `x` pixels. The transition smooths pointer jitter.
 */
export const depth = (x: number, y = x * 0.6): React.CSSProperties => ({
  transform: `translate(calc(var(--px, 0) * ${x}px), calc(var(--py, 0) * ${y}px))`,
  transition: "transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1)",
});

// Integer-only PRNG and rounded output so server and browser render identical styles.
function starField(count: number, seed: number, maxY: number) {
  let s = seed;
  const next = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  const round = (n: number) => Math.round(n * 100) / 100;
  return Array.from({ length: count }, () => ({
    x: round(next() * 100),
    y: round(next() * maxY),
    size: next() < 0.18 ? 2.5 : 1.5,
    t: round(3 + next() * 4),
    d: round(-next() * 6),
  }));
}

export function Stars({ count = 46, seed = 20261210, maxY = 55 }: { count?: number; seed?: number; maxY?: number }) {
  return (
    <>
      {starField(count, seed, maxY).map((s, i) => (
        <span
          key={i}
          aria-hidden
          className="star absolute rounded-full bg-white"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            "--t": `${s.t}s`,
            "--d": `${s.d}s`,
          }}
        />
      ))}
    </>
  );
}

const SHOOTING = [
  { top: "12%", left: "78%", delay: "1.5s", dur: "9s" },
  { top: "22%", left: "52%", delay: "6s", dur: "13s" },
  { top: "6%", left: "34%", delay: "10s", dur: "17s" },
];

export function ShootingStars() {
  return (
    <>
      {SHOOTING.map((s, i) => (
        <span
          key={i}
          aria-hidden
          className="shooting-star absolute h-px w-40 bg-gradient-to-r from-white via-white/40 to-transparent"
          style={{ top: s.top, left: s.left, animationDelay: s.delay, animationDuration: s.dur }}
        />
      ))}
    </>
  );
}

/**
 * Dusk sky, setting sun and layered dunes. Purely decorative; place inside a
 * `relative overflow-hidden` container. `frontDune` lets the nearest dune melt
 * into whatever sits below the scene.
 */
export function DuskScene({
  stars = 46,
  seed,
  shooting = false,
  sunClassName = "bottom-[16%] left-[34%] size-[22rem]",
  frontDune,
  parallax = 1,
  sun = true,
  dunes = true,
  sky = "dusk",
  className,
}: {
  stars?: number;
  seed?: number;
  shooting?: boolean;
  sunClassName?: string;
  frontDune?: string;
  parallax?: number;
  /** Draw the setting sun. Reserve for the landing hero so it stays special. */
  sun?: boolean;
  dunes?: boolean;
  /** "dusk" fades to an apricot horizon; "night" is the after-sunset version. */
  sky?: "dusk" | "night";
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (name: string) => `${name}-${uid}`;
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      <div
        className={cn(
          "absolute inset-0",
          sky === "dusk"
            ? "bg-[linear-gradient(180deg,#191630_0%,#2a2350_38%,#5b3f6e_62%,#b7707a_80%,#f0a77c_100%)]"
            : "bg-[linear-gradient(180deg,#14112a_0%,#1f1b3e_45%,#2e2550_75%,#45325a_100%)]",
        )}
      />
      {sky === "night" ? (
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-[radial-gradient(60%_100%_at_50%_100%,rgb(240_167_124/0.18),transparent)]" />
      ) : null}
      <div className="absolute inset-0" style={depth(-4 * parallax)}>
        <Stars count={stars} seed={seed} />
      </div>
      {shooting ? <ShootingStars /> : null}
      {sun ? (
        <div className={cn("absolute", sunClassName)} style={depth(-8 * parallax, -5 * parallax)}>
          <div className="sun-rise relative size-full">
            <div className="absolute -inset-24 rounded-full bg-[radial-gradient(circle,rgb(255_190_130/0.45),transparent_62%)]" />
            <div className="absolute inset-0 rounded-full bg-[linear-gradient(180deg,#ffd59a,#f39a78_70%,#d9707a)]" />
          </div>
        </div>
      ) : null}
      {dunes ? (
        <svg
          viewBox="0 0 800 300"
          preserveAspectRatio="none"
          className="absolute inset-x-[-4%] bottom-0 h-[34%] w-[108%]"
        >
          <defs>
            <linearGradient id={id("dune-a")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7a4a6c" />
              <stop offset="1" stopColor="#4a2f55" />
            </linearGradient>
            <linearGradient id={id("dune-b")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4e3560" />
              <stop offset="1" stopColor="#2c2244" />
            </linearGradient>
            <linearGradient id={id("dune-c")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2f2648" />
              <stop offset="1" stopColor="#1b1730" />
            </linearGradient>
          </defs>
          <g style={depth(3 * parallax, 0)}>
            <path d="M0 90C120 40 240 60 360 95S600 140 800 70V300H0Z" fill={`url(#${id("dune-a")})`} />
          </g>
          <g style={depth(6 * parallax, 0)}>
            <path d="M0 160C160 110 300 130 430 170S650 210 800 140V300H0Z" fill={`url(#${id("dune-b")})`} />
            <path
              d="M0 175C160 125 300 145 430 185S650 225 800 155"
              fill="none"
              stroke="#f0a77c"
              strokeOpacity="0.18"
            />
          </g>
          <g style={depth(10 * parallax, 0)}>
            <path
              d="M0 230C200 190 380 200 520 235S700 260 800 220V300H0Z"
              fill={frontDune ?? `url(#${id("dune-c")})`}
            />
            {frontDune ? null : (
              <path
                d="M0 245C200 205 380 215 520 250S700 275 800 235"
                fill="none"
                stroke="#f0a77c"
                strokeOpacity="0.18"
              />
            )}
          </g>
        </svg>
      ) : null}
    </div>
  );
}

const EVENTS = [
  { asset: "Unboxing, vertical", who: "@dev.makes", note: "Ends in 12 days", tone: "bg-[#f0b55f]" },
  { asset: "Holiday gifting reel", who: "@noor.home", note: "Renewed to March", tone: "bg-[#8fd1b5]" },
  {
    asset: "Spring launch, 30s cut",
    who: "@maya.outdoors",
    note: "Expired today. Pull from Meta",
    tone: "bg-[#ef8f9f]",
  },
  { asset: "Trail test, story set", who: "@juniper.runs", note: "Ends in 3 days", tone: "bg-[#f0b55f]" },
  { asset: "Founder Q&A clip", who: "@lena.builds", note: "Confirmed: paid, 90 days", tone: "bg-[#a9b0f2]" },
];

/** Frosted alert cards that cycle, showing the kind of thing Hourglass tells you. */
export function EventStack({ className, interval = 2800 }: { className?: string; interval?: number }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % EVENTS.length), interval);
    return () => window.clearInterval(id);
  }, [interval]);
  const n = EVENTS.length;
  return (
    <div className={cn("relative h-40 w-72", className)} aria-live="polite">
      {EVENTS.map((e, i) => {
        const slot = (i - index + n) % n;
        const style =
          slot === 0
            ? "translate-y-0 scale-100 opacity-100"
            : slot === 1
              ? "translate-y-3 scale-[0.95] opacity-60"
              : slot === 2
                ? "translate-y-6 scale-[0.9] opacity-25"
                : slot === n - 1
                  ? "-translate-y-10 scale-100 opacity-0"
                  : "translate-y-8 scale-[0.88] opacity-0";
        return (
          <div
            key={e.asset}
            aria-hidden={slot !== 0}
            style={{ zIndex: n - slot }}
            className={cn(
              "absolute inset-x-0 top-0 flex items-center gap-3 rounded-xl border border-white/15 bg-[#1f1a3c]/75 px-4 py-3 text-white shadow-[0_20px_40px_-20px_rgb(0_0_0/0.6)] backdrop-blur-xl transition-all duration-700 ease-[var(--ease-out-soft)]",
              style,
            )}
          >
            <span className={cn("size-2 shrink-0 rounded-full shadow-[0_0_12px_currentColor]", e.tone)} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{e.asset}</span>
              <span className="block truncate text-xs text-white/65">
                {e.who} · {e.note}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
