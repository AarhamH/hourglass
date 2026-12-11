import { useEffect, useRef } from "react";
import type { AdRightsStatus } from "@hourglass/core";

export type DuplicateWarningProps = {
  status: AdRightsStatus;
  endDate: string | null;
  onCancel: () => void;
  onContinue: () => void;
};

export function DuplicateWarning({ status, endDate, onCancel, onContinue }: DuplicateWarningProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);
  const verb = status === "expiring" ? "expiring soon" : "expired";
  return (
    <div className="hg-overlay">
      <div
        className="hg-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="hg-dw-title"
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
        }}
      >
        <h2 id="hg-dw-title">Usage rights {verb}</h2>
        <p>
          The creator rights for this ad are {verb}
          {endDate ? ` (end date ${endDate})` : ""}. Duplicating it may run the ad without permission.
        </p>
        <div className="hg-actions">
          <button type="button" ref={cancelRef} onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="hg-danger" onClick={onContinue}>
            Duplicate anyway
          </button>
        </div>
      </div>
    </div>
  );
}
