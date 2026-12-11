"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/common/empty-state";

const POLL_MS = 3000;
const MAX_POLL_MS = 3 * 60 * 1000;

/** Shown while the worker reads the contract. Refreshes the route until the status changes. */
export function ExtractionPending() {
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const id = setInterval(() => {
      if (Date.now() - started >= MAX_POLL_MS) {
        clearInterval(id);
        setTimedOut(true);
        return;
      }
      router.refresh();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [router]);

  return (
    <EmptyState
      title="Reading the contract"
      description={
        timedOut ? "Still working, refresh later." : "Reading the contract. This page updates automatically."
      }
    />
  );
}
