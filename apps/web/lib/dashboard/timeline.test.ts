import { describe, expect, it } from "vitest";
import { WINDOW, placeItems, xFor } from "./timeline";

const item = (id: string, daysLeft: number) => ({ id, label: id, daysLeft, status: "ok" as const, endDate: null });

describe("xFor", () => {
  it("maps the window edges to 0 and 100", () => {
    expect(xFor(-WINDOW.past)).toBe(0);
    expect(xFor(WINDOW.future)).toBe(100);
  });
  it("clamps values outside the window", () => {
    expect(xFor(-500)).toBe(0);
    expect(xFor(500)).toBe(100);
  });
});

describe("placeItems", () => {
  it("sorts by days left and flags clamped items", () => {
    const placed = placeItems([item("b", 200), item("a", 5)]);
    expect(placed.map((p) => p.id)).toEqual(["a", "b"]);
    expect(placed[1]?.clamped).toBe(true);
  });
  it("moves close neighbours to another lane", () => {
    const placed = placeItems([item("a", 10), item("b", 11), item("c", 60)]);
    expect(placed[0]?.lane).toBe(0);
    expect(placed[1]?.lane).toBe(1);
    expect(placed[2]?.lane).toBe(0);
  });
});
