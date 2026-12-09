import { z } from "zod";
import { REVIEW_LANGUAGES } from "../../types/domain";
import { validateGoogleReviewUrl } from "./google-url";
import { normalizeSlug, validateSlug } from "../utils/slug";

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
  is_active: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export type RestaurantProfileInput = z.infer<typeof restaurantProfileSchema>;
export type MenuCategoryInput = z.infer<typeof menuCategorySchema>;
export type MenuItemInput = z.infer<typeof menuItemSchema>;
