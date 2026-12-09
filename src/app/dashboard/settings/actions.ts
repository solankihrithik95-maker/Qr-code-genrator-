"use server";

import { revalidatePath } from "next/cache";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { restaurantProfileSchema } from "@/lib/validators/restaurant";

export interface SettingsActionResult {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<Record<"name" | "slug" | "description" | "google_review_url" | "default_language", string>>;
}

export async function updateRestaurantSettingsAction(
  payload: {
    name: string;
    slug: string;
    description?: string;
    google_review_url: string;
    default_language: string;
  },
): Promise<SettingsActionResult> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message: "You must be signed in to update restaurant settings.",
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
      message: parsed.error.issues[0]?.message ?? "Please fix the highlighted fields.",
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
    })
    .eq("id", context.restaurant.id);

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

  return {
    ok: true,
    message: "Restaurant settings saved successfully.",
  };
}

export async function updateRestaurantLogoUrlAction(
  logoUrl: string | null,
): Promise<{ ok: boolean; message: string }> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message: "You must be signed in to update the restaurant logo.",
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

  return {
    ok: true,
    message: logoUrl ? "Restaurant logo updated." : "Restaurant logo removed.",
  };
}
