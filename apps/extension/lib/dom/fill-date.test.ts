import { describe, expect, it, vi } from "vitest";
import { formatForInput, setInputValue } from "./fill-date";

describe("formatForInput", () => {
  it("formats for each supported locale", () => {
    expect(formatForInput("2026-06-30")).toBe("06/30/2026");
    expect(formatForInput("2026-06-30", "DD/MM/YYYY")).toBe("30/06/2026");
    expect(formatForInput("2026-06-30", "YYYY-MM-DD")).toBe("2026-06-30");
  });
});

describe("setInputValue", () => {
  it("sets the value and fires input and change", () => {
    const input = document.createElement("input");
    document.body.append(input);
    const onInput = vi.fn();
    const onChange = vi.fn();
    document.body.addEventListener("input", onInput);
    document.body.addEventListener("change", onChange);
    setInputValue(input, "06/30/2026");
    expect(input.value).toBe("06/30/2026");
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
