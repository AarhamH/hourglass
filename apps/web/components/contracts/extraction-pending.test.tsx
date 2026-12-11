import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import { ExtractionPending } from "./extraction-pending";

describe("ExtractionPending", () => {
  it("shows the initial reading message", () => {
    expect(renderToStaticMarkup(<ExtractionPending />)).toContain(
      "Reading the contract. This page updates automatically.",
    );
  });
});
