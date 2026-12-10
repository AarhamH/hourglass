import type { RightsStatus } from "@hourglass/core";
import { type DashboardRow, isConfirmedWithEndDate } from "./rows";

export type TimelineItem = {
  id: string;
  label: string;
  daysLeft: number;
  status: RightsStatus;
  endDate: string | null;
};
export type PlacedItem = TimelineItem & { x: number; lane: number; clamped: boolean };

export const WINDOW = { past: 14, future: 90 } as const;
const LANES = 3;
const MIN_GAP = 4; // percent of width before a marker moves to the next lane

/** Confirmed rows with an end date, as timeline items. */
export function timelineItems(rows: DashboardRow[]): TimelineItem[] {
  return rows
    .filter(isConfirmedWithEndDate)
    .map((r) => ({ id: r.key, label: r.assetName, daysLeft: r.daysLeft, status: r.status, endDate: r.endDate }));
}

/** Horizontal position (0..100) for a day offset within the window. */
export function xFor(daysLeft: number): number {
  const span = WINDOW.past + WINDOW.future;
  const clamped = Math.min(WINDOW.future, Math.max(-WINDOW.past, daysLeft));
  return ((clamped + WINDOW.past) / span) * 100;
}

/** Positions markers and spreads near-neighbours across lanes so they don't overlap. */
export function placeItems(items: TimelineItem[]): PlacedItem[] {
  const lastX = Array<number>(LANES).fill(-Infinity);
  return [...items]
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .map((item) => {
      const x = xFor(item.daysLeft);
      let lane = lastX.findIndex((prev) => x - prev >= MIN_GAP);
      if (lane === -1) lane = 0;
      lastX[lane] = x;
      return { ...item, x, lane, clamped: item.daysLeft < -WINDOW.past || item.daysLeft > WINDOW.future };
    });
}
