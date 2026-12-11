import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PopupView } from "./popup-view";

afterEach(cleanup);
const settings = { statusBadges: true, adAge: false };
const base = { settings, onToggle: vi.fn(), appUrl: "https://app.test" };

describe("PopupView", () => {
  it("signed in", () => {
    render(<PopupView {...base} connection={{ state: "signed_in", orgName: "Acme" }} />);
    expect(screen.getByText("Signed in to Acme")).toBeTruthy();
    expect(screen.getByLabelText("Rights badges (Hourglass account)").hasAttribute("disabled")).toBe(false);
  });
  it("signed out links to login and disables rights toggle but not Ad Age", () => {
    render(<PopupView {...base} connection={{ state: "signed_out" }} />);
    expect(screen.getByText("Sign in to Hourglass").getAttribute("href")).toBe("https://app.test/login");
    expect(screen.getByLabelText("Rights badges (Hourglass account)").hasAttribute("disabled")).toBe(true);
    expect(screen.getByLabelText("Ad Age (free)").hasAttribute("disabled")).toBe(false);
  });
  it("offline", () => {
    render(<PopupView {...base} connection={{ state: "offline" }} />);
    expect(screen.getByText(/Can't reach/)).toBeTruthy();
    expect(screen.getByText("Open dashboard")).toBeTruthy();
  });
  it("toggles call onToggle", () => {
    const onToggle = vi.fn();
    render(<PopupView {...base} onToggle={onToggle} connection={{ state: "signed_in", orgName: "A" }} />);
    fireEvent.click(screen.getByLabelText("Ad Age (free)"));
    expect(onToggle).toHaveBeenCalledWith("adAge", true);
    fireEvent.click(screen.getByLabelText("Rights badges (Hourglass account)"));
    expect(onToggle).toHaveBeenCalledWith("statusBadges", false);
  });
});
