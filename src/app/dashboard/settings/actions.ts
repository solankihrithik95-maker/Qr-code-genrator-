"use server";

import { revalidatePath } from "next/cache";
import {
  canManageRestaurantSettings,
  getAuthenticatedAdminContext,
} from "@/lib/auth/restaurant-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { restaurantProfileSchema } from "@/lib/validators/restaurant";
import type { MenuThemePreset, RestaurantThemeConfig } from "@/types/domain";

export interface SettingsActionResult {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<
    Record<
      "name" | "slug" | "description" | "google_review_url" | "default_language",
      string
    >
  >;
}

export async function updateRestaurantSettingsAction(payload: {
  name: string;
  slug: string;
  description?: string;
  google_review_url: string;
  default_language: string;
  theme_preset?: MenuThemePreset;
  theme_config?: RestaurantThemeConfig;
  phone?: string | null;
  address?: string | null;
  timings?: string | null;
  highlights_badges?: string[];
}): Promise<SettingsActionResult> {
  const context = await getAuthenticatedAdminContext();
  if (context.status === "suspended") {
    return {
      ok: false,
      message: "Your dashboard membership has been paused.",
    };
  }
  if (context.status !== "ready") {
    return {
      ok: false,
      message: "You must be signed in to update restaurant settings.",
    };
  }
  if (!canManageRestaurantSettings(context.profile.role)) {
    return {
      ok: false,
      message: "Only the restaurant owner can update profile settings.",
    };
  }

  const parsed = restaurantProfileSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: SettingsActionResult["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        key === "name" ||
        key === "slug" ||
        key === "description" ||
        key === "google_review_url" ||
        key === "default_language"
      ) {
        fieldErrors[key] = issue.message;
      }
    }

    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client is unavailable." };
  }

  const { error } = await supabase
    .from("restaurants")
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description,
      google_review_url: parsed.data.google_review_url,
      default_language: parsed.data.default_language,
      theme_preset: parsed.data.theme_preset,
      theme_config: parsed.data.theme_config ?? {},
      phone: parsed.data.phone ?? null,
      address: parsed.data.address ?? null,
      timings: parsed.data.timings ?? null,
      highlights_badges: parsed.data.highlights_badges ?? [],
    })
    .eq("id", context.restaurant.id);

  // Backwards-compatible fallback before migration 008 columns exist
  if (error?.code === "42703") {
    const legacyRes = await supabase
      .from("restaurants")
      .update({
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description,
        google_review_url: parsed.data.google_review_url,
        default_language: parsed.data.default_language,
      })
      .eq("id", context.restaurant.id);

    if (legacyRes.error) {
      return { ok: false, message: legacyRes.error.message };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    revalidatePath(`/r/${parsed.data.slug}`);
    return {
      ok: true,
      message:
        "Core settings saved. Run migration 008_custom_themes_and_menu_pricing.sql to persist custom menu themes and outlet contact details.",
    };
  }

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: `The slug "${parsed.data.slug}" is already used by another restaurant.`,
        fieldErrors: {
          slug: "This slug is already taken. Choose a unique slug.",
        },
      };
    }

    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/r/${parsed.data.slug}`);

  return {
    ok: true,
    message: "Restaurant branding, theme, and settings saved successfully.",
  };
}

export async function updateRestaurantLogoUrlAction(
  logoUrl: string | null,
): Promise<{ ok: boolean; message: string }> {
  const context = await getAuthenticatedAdminContext();
  if (context.status === "suspended") {
    return {
      ok: false,
      message: "Your dashboard membership has been paused.",
    };
  }
  if (context.status !== "ready") {
    return {
      ok: false,
      message: "You must be signed in to update the restaurant logo.",
    };
  }
  if (!canManageRestaurantSettings(context.profile.role)) {
    return {
      ok: false,
      message: "Only the restaurant owner can update the restaurant logo.",
    };
  }

  if (logoUrl !== null) {
    try {
      const parsed = new URL(logoUrl);
      if (parsed.protocol !== "https:") {
        return { ok: false, message: "Logo URL must use HTTPS." };
      }
    } catch {
      return { ok: false, message: "Invalid logo URL." };
    }
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client is unavailable." };
  }

  const { error } = await supabase
    .from("restaurants")
    .update({ logo_url: logoUrl })
    .eq("id", context.restaurant.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/r/${context.restaurant.slug}`);

  return {
    ok: true,
    message: logoUrl ? "Restaurant logo updated." : "Restaurant logo removed.",
  };
}

export async function toggleRestaurantPublicEnabledAction(
  publicEnabled: boolean,
): Promise<{ ok: boolean; message: string; publicEnabled?: boolean }> {
  const context = await getAuthenticatedAdminContext();
  if (context.status === "suspended") {
    return {
      ok: false,
      message: "Your dashboard membership has been paused.",
    };
  }
  if (context.status !== "ready") {
    return {
      ok: false,
      message: "You must be signed in to change outlet availability.",
    };
  }
  if (!canManageRestaurantSettings(context.profile.role)) {
    return {
      ok: false,
      message: "Only the restaurant owner can pause or resume the public QR.",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client is unavailable." };
  }

  const { error } = await supabase
    .from("restaurants")
    .update({
      public_enabled: publicEnabled,
      paused_at: publicEnabled ? null : new Date().toISOString(),
      paused_by: publicEnabled ? null : context.user.id,
    })
    .eq("id", context.restaurant.id);

  if (error) {
    if (error.code === "42703") {
      return {
        ok: false,
        message:
          "Pause/resume requires migration 007_p1_placement_and_pause.sql in Supabase first.",
      };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/r/${context.restaurant.slug}`);

  return {
    ok: true,
    publicEnabled,
    message: publicEnabled
      ? "Public QR page resumed and live for diners."
      : "Public QR page paused. Existing QR links and menu data remain saved.",
  };
}
