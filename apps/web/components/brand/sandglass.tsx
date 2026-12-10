"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

const GLASS =
  "M24 12H96C96 48 64 62 60 80C64 98 96 112 96 148H24C24 112 56 98 60 80C56 62 24 48 24 12Z";

/** Hourglass that drains, then flips. Pure CSS animation; static under reduced motion. */
export function SandGlass({
  className,
  cycle = 7,
  label,
  grains = 0,
  highlight = false,
}: {
  className?: string;
  cycle?: number;
  label?: string;
  /** Number of individual falling grains drawn in the stream. */
  grains?: number;
  /** Adds a faint reflection on the glass. */
  highlight?: boolean;
}) {
  const clip = `glass-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg
      viewBox="0 0 120 160"
      className={cn("h-40 w-auto overflow-visible", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ "--cycle": `${cycle}s` } as React.CSSProperties}
    >
      <defs>
        <clipPath id={clip}>
          <path d={GLASS} />
        </clipPath>
      </defs>
      <g className="sandglass">
        <g clipPath={`url(#${clip})`}>
          {/* The two sand bodies are exact 180° mirrors about the neck (60,80), so the
              frame after the turn matches the first frame of the next cycle. */}
          <path className="top-sand" d="M120 12V52Q60 64 0 52V12Z" fill="var(--sand)" />
          <path className="bottom-sand" d="M0 148V108Q60 96 120 108V148Z" fill="var(--sand)" />
          <line
            className="stream"
            x1="60"
            y1="80"
            x2="60"
            y2="146"
            stroke="var(--sand)"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
          {grains > 0 ? (
            <g className="grains">
              {Array.from({ length: grains }, (_, i) => (
                <circle
                  key={i}
                  className="grain-dot"
                  cx={60 + ((i * 37) % 7) - 3}
                  cy={82}
                  r={1.4}
                  fill="var(--sand)"
                  style={{ animationDelay: `${(i / grains) * -1.1}s`, "--fall": `${48 + ((i * 13) % 14)}px` } as React.CSSProperties}
                />
              ))}
            </g>
          ) : null}
        </g>
        <path d={GLASS} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        {highlight ? (
          // Drawn twice, the second copy turned 180° about the neck, so the
          // reflection looks the same before and after each turn.
          <g fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round">
            <path d="M33 20C35 40 46 54 54 64M33 140C35 124 42 112 50 104" />
            <path d="M33 20C35 40 46 54 54 64M33 140C35 124 42 112 50 104" transform="rotate(180 60 80)" />
          </g>
        ) : null}
        <path d="M14 12H106M14 148H106" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
