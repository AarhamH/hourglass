import { cn } from "@/lib/utils";

// Line-drawn dune contours, tiled twice so the slow horizontal drift loops seamlessly.
const LINES = Array.from({ length: 9 }, (_, i) => {
  const y = 40 + i * 26;
  const a = 18 + (i % 3) * 8;
  return `M0 ${y} C150 ${y - a} 250 ${y + a} 400 ${y} S650 ${y - a} 800 ${y}`;
});

export function Dunes({ className, animated = true }: { className?: string; animated?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <svg
        viewBox="0 0 1600 300"
        preserveAspectRatio="none"
        className={cn("h-full w-[200%]", animated && "dunes-drift")}
      >
        {[0, 800].map((dx) => (
          <g key={dx} transform={`translate(${dx} 0)`} fill="none" stroke="currentColor" strokeWidth="1">
            {LINES.map((d, i) => (
              <path key={i} d={d} opacity={0.35 + (i % 3) * 0.2} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
