import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type Feature, FEATURE_KEYS, type PlanId, PLAN_ORDER, planAllows } from "@hourglass/core";
import { describe, expect, it } from "vitest";
import { routes } from "@/lib/routes";
import { PlanProvider, useFeature } from "./plan-context";
import { PaidFeatureNote, PlanGate } from "./plan-gate";

function render(plan: PlanId, node: ReactNode): string {
  return renderToStaticMarkup(<PlanProvider plan={plan}>{node}</PlanProvider>);
}

function gate(plan: PlanId, feature: Feature): string {
  return render(
    plan,
    <PlanGate feature={feature}>
      {(locked) => (
        <button type="button" disabled={locked}>
          {locked ? "locked" : "open"}
        </button>
      )}
    </PlanGate>,
  );
}

describe("PlanGate", () => {
  it("renders the control enabled, with no paid mark, when the plan includes the feature", () => {
    const html = gate("growth", "renewals");
    expect(html).toBe('<button type="button">open</button>');
  });

  it("renders the control disabled with the crown mark when the plan doesn't", () => {
    const html = gate("free", "renewals");
    expect(html).toContain('<button type="button" disabled="">locked</button>');
    expect(html).toContain('data-paid-feature="renewals"');
    expect(html).toContain('aria-label="Renewal workflow is a paid feature. See plans."');
    expect(html).toContain('aria-expanded="false"');
  });

  it("follows the core registry for every feature on every plan", () => {
    for (const feature of FEATURE_KEYS) {
      for (const plan of PLAN_ORDER) {
        const html = gate(plan, feature);
        expect(html.includes("data-paid-feature")).toBe(!planAllows(plan, feature));
      }
    }
  });

  it("does not render the speech bubble until it is opened", () => {
    expect(gate("free", "slack")).not.toContain("See plans</a>");
  });
});

describe("useFeature", () => {
  function Probe({ feature }: { feature: Feature }) {
    return <>{String(useFeature(feature))}</>;
  }

  it("reads the plan from the provider", () => {
    expect(render("starter", <Probe feature="slack" />)).toBe("false");
    expect(render("agency", <Probe feature="slack" />)).toBe("true");
  });

  it("throws without a provider rather than silently locking", () => {
    expect(() => renderToStaticMarkup(<Probe feature="slack" />)).toThrow(/PlanProvider/);
  });
});

describe("PaidFeatureNote (speech bubble)", () => {
  it("says the feature is paid, names the plans and links to them", () => {
    const html = renderToStaticMarkup(<PaidFeatureNote feature="renewals" />);
    expect(html).toContain("Renewal workflow is a paid feature");
    expect(html).toContain("Available on the Growth and Agency plans.");
    expect(html).toContain(`href="${routes.settings}"`);
    expect(html).toContain("See plans");
  });

  it("uses the registry label", () => {
    expect(renderToStaticMarkup(<PaidFeatureNote feature="slack" />)).toContain("Slack alerts is a paid feature");
  });
});
