import { z } from "zod";
import {
  QR_EVENT_TYPES,
  REVIEW_LANGUAGES,
  REVIEW_STYLES,
} from "../../types/domain";

export const generateReviewRequestSchema = z.object({
  restaurantSlug: z.string().trim().min(2).max(80),
  selectedItemIds: z.array(z.string().uuid()).max(15).default([]),
  language: z.enum(REVIEW_LANGUAGES).default("english"),
  style: z.enum(REVIEW_STYLES).default("natural"),
  experienceNote: z
    .string()
    .trim()
    .max(240, "Experience note must be 240 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const qrEventRequestSchema = z.object({
  restaurantSlug: z.string().trim().min(2).max(80),
  eventType: z.enum(QR_EVENT_TYPES),
});

export type GenerateReviewRequest = z.infer<typeof generateReviewRequestSchema>;
export type QrEventRequest = z.infer<typeof qrEventRequestSchema>;
