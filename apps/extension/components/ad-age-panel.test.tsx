import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { summarizeAdAge } from "../lib/ad-age/summary";
import { AdAgePanel } from "./ad-age-panel";

afterEach(cleanup);

const summary = summarizeAdAge(
  [
    { adId: "new", startIso: "2026-05-30", isPartnership: false },
    { adId: "old", startIso: "2026-01-01", isPartnership: true },
  ],
  "2026-06-01",
);

describe("AdAgePanel", () => {
  it("lists oldest first and calls back on click", () => {
    const onSelect = vi.fn();
    render(<AdAgePanel summary={summary} onSelect={onSelect} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]?.textContent).toContain("old");
    fireEvent.click(buttons[1] as HTMLElement);
    expect(onSelect).toHaveBeenCalledWith("new");
  });
  it("renders the CTA with utm param", () => {
    render(<AdAgePanel summary={summary} onSelect={vi.fn()} />);
    expect(screen.getByRole("link").getAttribute("href")).toContain("?utm_source=ad_age_extension");
  });
});
