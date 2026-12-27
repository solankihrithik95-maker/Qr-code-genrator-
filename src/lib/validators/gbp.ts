import { z } from "zod";
import { REVIEW_LANGUAGES } from "@/types/domain";

export const REPLY_TONES = ["warm", "seo", "recovery"] as const;
export type ReplyTone = (typeof REPLY_TONES)[number];

export const REPLY_TONE_LABELS: Record<
  ReplyTone,
  { label: string; hint: string }
> = {
  warm: {
    label: "Warm Thank You",
    hint: "Friendly & appreciative",
  },
  seo: {
    label: "Dish & Locality Context",
    hint: "Naturally mentions dishes & area context",
  },
  recovery: {
    label: "Service Recovery",
    hint: "Polite apology for 1–3★ feedback",
  },
};

export const POST_TOPICS = ["STANDARD", "OFFER", "EVENT"] as const;
export type GbpPostTopic = (typeof POST_TOPICS)[number];

export const POST_TOPIC_LABELS: Record<GbpPostTopic, string> = {
  STANDARD: "What's New",
  OFFER: "Special Offer",
  EVENT: "Event / Spotlight",
};

export const POST_CTAS = ["ORDER", "CALL", "LEARN_MORE"] as const;
export type GbpPostCta = (typeof POST_CTAS)[number];

export const POST_CTA_LABELS: Record<GbpPostCta, string> = {
  ORDER: "Order online",
  CALL: "Call now",
  LEARN_MORE: "Learn more",
};

const ISO_DATE_INPUT_REGEX =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

export const gbpReplyRequestSchema = z.object({
  customerReview: z
    .string()
    .trim()
    .min(2, "Paste the customer review text first.")
    .max(1000, "Customer review must be 1000 characters or fewer."),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  tone: z.enum(REPLY_TONES).default("warm"),
  language: z.enum(REVIEW_LANGUAGES).default("english"),
});

export const gbpPostGenerateSchema = z.object({
  topicType: z.enum(POST_TOPICS).default("STANDARD"),
  ctaType: z.enum(POST_CTAS).default("LEARN_MORE"),
  featuredDish: z.string().trim().max(80).optional(),
  promoAngle: z
    .string()
    .trim()
    .max(240, "Details must be 240 characters or fewer.")
    .optional(),
  language: z.enum(REVIEW_LANGUAGES).default("english"),
  scheduledFor: z
    .string()
    .trim()
    .max(40, "Scheduled timestamp format is invalid.")
    .optional()
    .superRefine((val, ctx) => {
      if (!val || val.length === 0) return;
      if (!ISO_DATE_INPUT_REGEX.test(val)) {
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid schedule date and time.",
        });
        return;
      }
      const parsed = new Date(val);
      if (Number.isNaN(parsed.getTime())) {
        ctx.addIssue({
          code: "custom",
          message: "Schedule date could not be parsed.",
        });
        return;
      }
      const year = parsed.getUTCFullYear();
      if (year < 2025 || year > 2035) {
        ctx.addIssue({
          code: "custom",
          message: "Schedule year must be between 2025 and 2035.",
        });
      }
    })
    .transform((v) => {
      if (!v || v.length === 0) return undefined;
      return new Date(v).toISOString();
    }),
  saveToQueue: z.boolean().default(true),
});

export const gbpPostPatchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["draft", "scheduled", "published"]),
});

export type GbpReplyRequest = z.infer<typeof gbpReplyRequestSchema>;
export type GbpPostGenerateRequest = z.infer<typeof gbpPostGenerateSchema>;
