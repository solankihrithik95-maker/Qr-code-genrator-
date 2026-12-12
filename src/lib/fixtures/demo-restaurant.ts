import type { PublicRestaurantData } from "@/types/domain";

export const FIXTURE_RESTAURANT_SLUG = "apnaa-thhikaanaa";

export const FIXTURE_PUBLIC_RESTAURANT: PublicRestaurantData = {
  restaurant: {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Apnaa Thhikaanaa",
    slug: FIXTURE_RESTAURANT_SLUG,
    logo_url: null,
    description: "SV Road, Dahisar East, Mumbai • Pure Veg Family Restaurant",
    google_review_url: "https://g.page/r/CeMBa4QMhN3gEAI/review",
    default_language: "hinglish",
  },
  categories: [
    {
      id: "22222222-2222-4222-8222-222222222201",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      name: "South Indian",
      display_order: 1,
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      name: "Pav Bhaji & Snacks",
      display_order: 2,
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      name: "Beverages",
      display_order: 3,
    },
  ],
  items: [
    {
      id: "11111111-1111-4111-8111-111111111101",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      category_id: "22222222-2222-4222-8222-222222222201",
      name: "Masala Dosa",
      description: "Crisp golden dosa stuffed with spiced potato bhaji, sambar & chutneys",
      image_url: null,
      is_active: true,
      display_order: 1,
    },
    {
      id: "11111111-1111-4111-8111-111111111102",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      category_id: "22222222-2222-4222-8222-222222222201",
      name: "Onion Uttapam",
      description: "Thick soft lentil pancake topped with fresh onions and coriander",
      image_url: null,
      is_active: true,
      display_order: 2,
    },
    {
      id: "11111111-1111-4111-8111-111111111103",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      category_id: "22222222-2222-4222-8222-222222222202",
      name: "Butter Pav Bhaji",
      description: "Slow-simmered mixed vegetable bhaji finished with butter & toasted pav",
      image_url: null,
      is_active: true,
      display_order: 1,
    },
    {
      id: "11111111-1111-4111-8111-111111111104",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      category_id: "22222222-2222-4222-8222-222222222203",
      name: "Filter Coffee",
      description: "Traditional frothy South Indian degree coffee",
      image_url: null,
      is_active: true,
      display_order: 1,
    },
  ],
};

export function isFixtureModeEnabled(): boolean {
  return (
    process.env.QR_USE_FIXTURES === "1" &&
    process.env.VERCEL !== "1" &&
    process.env.VERCEL_ENV !== "production"
  );
}

export function getFixtureRestaurantBySlug(
  rawSlug: string,
): PublicRestaurantData | null {
  const normalized = rawSlug.trim().toLowerCase();
  if (normalized === FIXTURE_RESTAURANT_SLUG) {
    return FIXTURE_PUBLIC_RESTAURANT;
  }
  return null;
}
