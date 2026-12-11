import { z } from "zod";

export const adStatusRequestSchema = z.object({
  adIds: z.array(z.string().regex(/^\d{1,30}$/)).max(200),
});

export type ParsedAdStatusRequest = { ok: true; adIds: string[] } | { ok: false };

export function parseAdStatusRequest(body: unknown): ParsedAdStatusRequest {
  const parsed = adStatusRequestSchema.safeParse(body);
  if (!parsed.success) return { ok: false };
  return { ok: true, adIds: [...new Set(parsed.data.adIds)] };
}
