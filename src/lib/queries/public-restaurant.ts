import { cache } from "react";
import {
  getFixtureRestaurantBySlug,
  isFixtureModeEnabled,
} from "@/lib/fixtures/demo-restaurant";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import type {
  MenuCategory,
  MenuItem,
  MenuThemePreset,
  PublicRestaurantData,
  RestaurantThemeConfig,
} from "@/types/domain";

const fetchPublicRestaurantCached = cache(
  async (
    normalizedSlug: string,
  ): Promise<{
    configured: boolean;
    paused?: boolean;
    data: PublicRestaurantData | null;
  }> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) {
      return { configured: false, data: null };
    }

    if (!normalizedSlug) {
      return { configured: true, data: null };
    }

    const { data: restaurant, error: restaurantError } = await supabase
      .from("restaurants")
      .select("*")
      .eq("slug", normalizedSlug)
      .maybeSingle();

    if (restaurantError || !restaurant) {
      return { configured: true, data: null };
    }

    if ("public_enabled" in restaurant && restaurant.public_enabled === false) {
      return { configured: true, paused: true, data: null };
    }

    const [categoriesRes, itemsRes] = await Promise.all([
      supabase
        .from("menu_categories")
        .select("id, restaurant_id, name, display_order")
        .eq("restaurant_id", restaurant.id)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("menu_items")
        .select("*")
        .eq("restaurant_id", restaurant.id)
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true }),
    ]);

    const rawRestaurant = restaurant as Record<string, unknown>;

    return {
      configured: true,
      data: {
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
          logo_url: restaurant.logo_url,
          description: restaurant.description,
          google_review_url: restaurant.google_review_url,
          default_language: restaurant.default_language,
          public_enabled: restaurant.public_enabled,
          theme_preset:
            (rawRestaurant.theme_preset as MenuThemePreset | undefined) ??
            (restaurant.slug === "apnaa-thhikaanaa"
              ? "mustard_green"
              : "default"),
          theme_config:
            (rawRestaurant.theme_config as
              | RestaurantThemeConfig
              | null
              | undefined) ?? null,
          phone: (rawRestaurant.phone as string | null | undefined) ?? null,
          address: (rawRestaurant.address as string | null | undefined) ?? null,
          timings: (rawRestaurant.timings as string | null | undefined) ?? null,
          highlights_badges: Array.isArray(rawRestaurant.highlights_badges)
            ? (rawRestaurant.highlights_badges as string[])
            : null,
          footer_notes: Array.isArray(rawRestaurant.footer_notes)
            ? (rawRestaurant.footer_notes as string[])
            : null,
        },
        categories: (categoriesRes.data ?? []) as MenuCategory[],
        items: (itemsRes.data ?? []) as MenuItem[],
      },
    };
  },
);

export async function getPublicRestaurantBySlug(
  rawSlug: string,
): Promise<{
  configured: boolean;
  paused?: boolean;
  data: PublicRestaurantData | null;
  initialSeed?: number;
}> {
  const initialSeed = Math.floor(Math.random() * 24);
  if (isFixtureModeEnabled()) {
    return {
      configured: true,
      data: getFixtureRestaurantBySlug(rawSlug),
      initialSeed,
    };
  }

  const normalizedSlug = rawSlug.trim().toLowerCase();
  const result = await fetchPublicRestaurantCached(normalizedSlug);
  return {
    ...result,
    initialSeed,
  };
}
