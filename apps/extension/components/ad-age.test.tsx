import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AdAgeChip } from "./ad-age-chip";
import { AdAgeCta } from "./ad-age-cta";

afterEach(cleanup);

describe("ad age", () => {
  it("chip shows days and creator tag", () => {
    render(<AdAgeChip days={123} isPartnership />);
    expect(screen.getByText("Running 123 days")).toBeTruthy();
    expect(screen.getByText("Creator")).toBeTruthy();
  });
  it("chip hides tag when not partnership", () => {
    render(<AdAgeChip days={5} isPartnership={false} />);
    expect(screen.queryByText("Creator")).toBeNull();
  });
  it("cta renders count and href", () => {
    render(<AdAgeCta count={3} href="https://h.test/x" />);
    const a = screen.getByRole("link");
    expect(a.textContent).toContain("3 creator ads running more than 90 days");
    expect(a.getAttribute("href")).toBe("https://h.test/x");
  });
  it("cta renders nothing at zero", () => {
    const { container } = render(<AdAgeCta count={0} href="x" />);
    expect(container.innerHTML).toBe("");
  });
});
