import type { StatusClient } from "./status/client";

export type Connection = { state: "signed_in"; orgName: string } | { state: "signed_out" } | { state: "offline" };

export async function checkConnection(client: StatusClient): Promise<Connection> {
  const result = await client.fetchStatuses([]);
  if (result.ok) return { state: "signed_in", orgName: result.orgName ?? "your organization" };
  return result.reason === "unauthenticated" ? { state: "signed_out" } : { state: "offline" };
}
