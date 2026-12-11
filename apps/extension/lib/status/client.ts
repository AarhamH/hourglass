import { MAX_BATCH, STATUS_PATH, appUrl } from "../config";
import { statusResponseSchema, type StatusMap, type StatusResult } from "./types";

export type StatusClient = {
  fetchStatuses(adIds: string[]): Promise<StatusResult>;
};

export function createHttpStatusClient(fetchImpl: typeof fetch = fetch): StatusClient {
  async function fetchBatch(adIds: string[]): Promise<StatusResult> {
    try {
      const res = await fetchImpl(appUrl(STATUS_PATH), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adIds }),
      });
      if (res.status === 401) return { ok: false, reason: "unauthenticated" };
      if (!res.ok) return { ok: false, reason: "network" };
      const parsed = statusResponseSchema.safeParse(await res.json());
      if (!parsed.success) return { ok: false, reason: "network" };
      return { ok: true, statuses: parsed.data.statuses, orgName: parsed.data.orgName };
    } catch {
      return { ok: false, reason: "network" };
    }
  }

  return {
    async fetchStatuses(adIds) {
      const ids = [...new Set(adIds)];
      if (ids.length === 0) return fetchBatch([]);
      const statuses: StatusMap = {};
      for (let i = 0; i < ids.length; i += MAX_BATCH) {
        const result = await fetchBatch(ids.slice(i, i + MAX_BATCH));
        if (!result.ok) return result;
        Object.assign(statuses, result.statuses);
      }
      return { ok: true, statuses };
    },
  };
}
