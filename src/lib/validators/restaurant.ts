import { z } from "zod";
import {
  DIETARY_TAGS,
  REVIEW_LANGUAGES,
  THEME_PRESET_IDS,
} from "../../types/domain";
import { validateGoogleReviewUrl } from "./google-url";
import { normalizeSlug, validateSlug } from "../utils/slug";

function isSafeMediaUrl(val: string): boolean {
  if (val.length > 300) return false;
  if (val.startsWith("/images/") && !val.includes("..") && !val.startsWith("//")) {
    return /^\/images\/[a-zA-Z0-9/._-]+$/.test(val);
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const safeImageUrlSchema = z
  .string()
  .trim()
  .max(300, "Image URL must be 300 characters or fewer.")
  .refine(
    isSafeMediaUrl,
    "Image URL must use HTTPS or a valid local /images/ path.",
  );

export const optionalSafeMediaUrlSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null))
  .refine(
    (val) => val === null || isSafeMediaUrl(val),
    "Image URL must use HTTPS or a valid local /images/ path.",
  );

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a 6-digit hex code like #0A5C2B")
  .nullable()
  .optional();

export const restaurantProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Restaurant name must be at least 2 characters.")
    .max(80, "Restaurant name must be under 80 characters."),
  slug: z
    .string()
    .trim()
    .transform((value) => normalizeSlug(value))
    .superRefine((slug, ctx) => {
      const check = validateSlug(slug);
      if (!check.valid) {
        ctx.addIssue({
          code: "custom",
          message: check.error,
        });
      }
    }),
  description: z
    .string()
    .trim()
    .max(240, "Description must be 240 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  google_review_url: z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      const result = validateGoogleReviewUrl(value);
      if (!result.valid) {
        ctx.addIssue({
          code: "custom",
          message: result.error,
        });
      }
    })
    .transform((value) => {
      const result = validateGoogleReviewUrl(value);
      return result.valid ? result.normalizedUrl : value;
    }),
  default_language: z.enum(REVIEW_LANGUAGES).default("english"),
  theme_preset: z.enum(THEME_PRESET_IDS).optional().default("default"),
  phone: z
    .string()
    .trim()
    .max(30, "Phone must be 30 characters or fewer.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  address: z
    .string()
    .trim()
    .max(240, "Address must be 240 characters or fewer.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  timings: z
    .string()
    .trim()
    .max(120, "Timings must be 120 characters or fewer.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  highlights_badges: z
    .array(z.string().trim().min(1).max(40))
    .max(8)
    .optional(),
  theme_config: z
    .object({
      canvasBg: hexColorSchema,
      primaryHex: hexColorSchema,
      accentHex: hexColorSchema,
      managedBy: z.string().trim().max(120).nullable().optional(),
      subtitleBadge: z.string().trim().max(60).nullable().optional(),
      deliveryLabel: z.string().trim().max(60).nullable().optional(),
      itemTerm: z.enum(["dishes", "services"]).nullable().optional(),
      heroImages: z.array(safeImageUrlSchema).max(6).nullable().optional(),
    })
    .optional(),
});

export const menuCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(60, "Category name must be 60 characters or fewer."),
  display_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const menuItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Item name must be at least 2 characters.")
    .max(80, "Item name must be 80 characters or fewer."),
  category_id: z
    .string()
    .uuid("Select a valid category.")
    .nullable()
    .optional()
    .transform((val) => val ?? null),
  description: z
    .string()
    .trim()
    .max(180, "Description must be 180 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  price_label: z
    .string()
    .trim()
    .max(24, "Price must be 24 characters or fewer.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  dietary_tag: z.enum(DIETARY_TAGS).nullable().optional(),
  is_popular: z.boolean().optional().default(false),
  is_active: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export type RestaurantProfileInput = z.infer<typeof restaurantProfileSchema>;
export type MenuCategoryInput = z.infer<typeof menuCategorySchema>;
export type MenuItemInput = z.infer<typeof menuItemSchema>;
