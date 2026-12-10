export type ReviewTone = "go" | "warn" | "stop" | "iris" | "muted";
export type ReviewStatus = { label: string; tone: ReviewTone };

/**
 * What a contract needs from the user, derived from extraction state and how many
 * of its terms have been confirmed. Drives the status pill on the contracts list.
 */
export function reviewStatus(extraction: string, total: number, unconfirmed: number): ReviewStatus {
  if (extraction === "failed") return { label: "Extraction failed", tone: "stop" };
  if (extraction === "pending") return { label: "Reading", tone: "warn" };
  if (total === 0) return { label: "No terms found", tone: "muted" };
  if (unconfirmed > 0) return { label: `${unconfirmed} of ${total} to review`, tone: "iris" };
  return { label: "All confirmed", tone: "go" };
}
