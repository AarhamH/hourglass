import { z } from "zod";

export const MAX_SCANNED_ADS = 500;

const scannedAdSchema = z.object({
  adId: z.string().regex(/^\d{1,30}$/),
  startedRunning: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  partnerHandle: z.string().trim().min(1).max(100).nullable(),
  isPartnership: z.boolean(),
});

export const creatorScanRequestSchema = z.object({
  pageUrl: z
    .string()
    .max(2000)
    .refine((u) => /^https:\/\/(www\.)?facebook\.com\/ads\/library(\/|\?|$)/.test(u), "must be a Meta Ad Library URL"),
  ads: z.array(scannedAdSchema).max(MAX_SCANNED_ADS),
});

export type CreatorScanRequest = z.infer<typeof creatorScanRequestSchema>;

export function parseCreatorScanRequest(body: unknown): { ok: true; value: CreatorScanRequest } | { ok: false } {
  const parsed = creatorScanRequestSchema.safeParse(body);
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false };
}
