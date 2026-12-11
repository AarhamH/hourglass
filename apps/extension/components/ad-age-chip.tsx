export function AdAgeChip({ days, isPartnership }: { days: number; isPartnership: boolean }) {
  return (
    <span className="hg-chip">
      <span>Running {days} days</span>
      {isPartnership ? <span className="hg-tag">Creator</span> : null}
    </span>
  );
}
