import { act } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { mountIsland, type Island } from "./mount";

describe("mountIsland", () => {
  it("reuses one host per anchor and renders inside the shadow root", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.body.innerHTML = '<div id="a"></div>';
    const anchor = document.getElementById("a");
    if (!anchor) throw new Error("missing anchor");
    let island: Island | undefined;
    await act(async () => {
      island = mountIsland(anchor, createElement("b", null, "one"), { position: "after" });
      mountIsland(anchor, createElement("b", null, "two"), { position: "after" });
    });
    const hosts = document.querySelectorAll("hg-root");
    expect(hosts).toHaveLength(1);
    expect(anchor.hasAttribute("data-hg-mounted")).toBe(true);
    expect(hosts[0]?.shadowRoot?.textContent).toContain("two");
    expect(document.body.textContent).not.toContain("two");
    await act(async () => island?.unmount());
    expect(document.querySelectorAll("hg-root")).toHaveLength(0);
  });
});
