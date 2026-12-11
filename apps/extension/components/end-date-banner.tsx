export type EndDateBannerProps = {
  /** The rights end date, already formatted for display. */
  endDateLabel: string;
  /** Whether the ad set's end date already matches the rights. */
  applied: boolean;
  onApply: () => void;
};

/** Sits by the ad set's end-date field: one click makes the ad stop the day its usage rights do. */
export function EndDateBanner({ endDateLabel, applied, onApply }: EndDateBannerProps) {
  if (applied) {
    return (
      <div className="hg-end-date hg-done" role="status">
        Ends with the creator&apos;s rights on {endDateLabel}. This ad can&apos;t outlive its licence.
      </div>
    );
  }
  return (
    <div className="hg-end-date" role="note">
      <span>Creator rights for this ad end {endDateLabel}.</span>
      <button type="button" onClick={onApply}>
        End the ad set that day
      </button>
    </div>
  );
}
