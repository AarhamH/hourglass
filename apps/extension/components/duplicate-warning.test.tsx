import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DuplicateWarning } from "./duplicate-warning";

function setup() {
  const onCancel = vi.fn();
  const onContinue = vi.fn();
  render(<DuplicateWarning status="expired" endDate="2026-01-01" onCancel={onCancel} onContinue={onContinue} />);
  return { onCancel, onContinue };
}

afterEach(cleanup);

describe("DuplicateWarning", () => {
  it("is an alertdialog with Cancel focused", () => {
    setup();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByText("Cancel"));
  });
  it("calls cancel", () => {
    const { onCancel, onContinue } = setup();
    fireEvent.click(screen.getByText("Cancel"));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onContinue).not.toHaveBeenCalled();
  });
  it("calls continue", () => {
    const { onCancel, onContinue } = setup();
    fireEvent.click(screen.getByText("Duplicate anyway"));
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });
  it("escape cancels", () => {
    const { onCancel } = setup();
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
