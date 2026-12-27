import { z } from "zod";
import { HIGHLIGHT_IDS, MAX_HIGHLIGHT_SELECTION } from "../reviews/highlights";
import {
  QR_EVENT_TYPES,
  QR_FLOW_MODES,
  QR_PLACEMENT_SOURCES,
  REVIEW_LANGUAGES,
  REVIEW_STYLES,
} from "../../types/domain";

export const generateReviewRequestSchema = z
  .object({
    restaurantSlug: z.string().trim().min(2).max(80),
    selectedItemIds: z.array(z.string().uuid()).max(15).default([]),
    language: z.enum(REVIEW_LANGUAGES).default("english"),
    style: z.enum(REVIEW_STYLES).default("short"),
    highlightIds: z
      .array(z.enum(HIGHLIGHT_IDS))
      .max(MAX_HIGHLIGHT_SELECTION)
      .default([]),
    experienceNote: z
      .string()
      .trim()
      .max(240, "Experience note must be 240 characters or fewer.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
  })
  .refine(
    (data) => Boolean(data.experienceNote) || data.highlightIds.length > 0,
    {
      message:
        "Please tap an experience highlight or share a short note before generating a draft.",
      path: ["experienceNote"],
    },
  );

export const qrEventRequestSchema = z.object({
  restaurantSlug: z.string().trim().min(2).max(80),
  eventType: z.enum(QR_EVENT_TYPES),
  source: z.enum(QR_PLACEMENT_SOURCES).default("unknown"),
  flowMode: z.enum(QR_FLOW_MODES).optional(),
  clientEventId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  selectedItemIds: z.array(z.string().uuid()).max(15).optional(),
  language: z.enum(REVIEW_LANGUAGES).optional(),
});

export type GenerateReviewRequest = z.infer<typeof generateReviewRequestSchema>;
export type QrEventRequest = z.infer<typeof qrEventRequestSchema>;
