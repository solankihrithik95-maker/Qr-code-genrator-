import {
  getFixtureRestaurantBySlug,
  isFixtureModeEnabled,
} from "@/lib/fixtures/demo-restaurant";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import type {
  MenuCategory,
  MenuItem,
  PublicRestaurantData,
} from "@/types/domain";

export async function getPublicRestaurantBySlug(
  rawSlug: string,
): Promise<{
  configured: boolean;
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

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return { configured: false, data: null };
  }

  const normalizedSlug = rawSlug.trim().toLowerCase();
  if (!normalizedSlug) {
    return { configured: true, data: null };
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .select(
      "id, name, slug, logo_url, description, google_review_url, default_language",
    )
    .eq("slug", normalizedSlug)
    .maybeSingle();

  if (restaurantError || !restaurant) {
    return { configured: true, data: null };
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
      .select(
        "id, restaurant_id, category_id, name, description, image_url, is_active, display_order",
      )
      .eq("restaurant_id", restaurant.id)
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  return {
    configured: true,
    initialSeed,
    data: {
      restaurant,
      categories: (categoriesRes.data ?? []) as MenuCategory[],
      items: (itemsRes.data ?? []) as MenuItem[],
    },
  };
}
