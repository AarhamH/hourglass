import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it("renders text labels", () => {
    expect(renderToStaticMarkup(<StatusBadge status="expired" />)).toContain("Expired");
    expect(renderToStaticMarkup(<StatusBadge status="ok" />)).toContain("OK");
    expect(renderToStaticMarkup(<StatusBadge status="ok" confirmed={false} />)).toContain("Unconfirmed");
  });
});
