import type { PublicRestaurantData } from "@/types/domain";

export const FIXTURE_RESTAURANT_SLUG = "apnaa-thhikaanaa";

export const FIXTURE_PUBLIC_RESTAURANT: PublicRestaurantData = {
  restaurant: {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Apnaa Thhikaanaa",
    slug: FIXTURE_RESTAURANT_SLUG,
    logo_url: "/images/apnaa/logo.svg",
    description:
      "Fast Food Restaurant • Managed By Vasant Sagar Restaurant, Nariman Point (Since 2000)",
    google_review_url: "https://g.page/r/CeMBa4QMhN3gEAI/review",
    default_language: "hinglish",
    theme_preset: "mustard_green",
    theme_config: {
      subtitleBadge: "Fast Food Restaurant",
      managedBy: "Managed By Vasant Sagar Restaurant, Nariman Point (Since 2000)",
      deliveryLabel: "Call for FREE Home Delivery",
      heroImages: [
        "/images/apnaa/masala-dosa.jpg",
        "/images/apnaa/pav-bhaji.jpg",
        "/images/apnaa/steam-idli.jpg",
        "/images/apnaa/medu-wada.jpg",
      ],
    },
    phone: "8591604747",
    address:
      "Shop No.1, Northern Supremous, Off. S.V. Road, Opp. Northern Heights, Dahisar East, Mumbai - 400068",
    timings: "08:00 AM to 11:30 PM",
    highlights_badges: ["Pure Veg", "Jain Food Available", "Free Home Delivery"],
    footer_notes: [
      "All rates are inclusive of tax.",
      "We use Refined Oil, Ghee & Amul Butter only.",
      "Orders cannot be cancelled once placed.",
    ],
  },
  categories: [
    {
      id: "22222222-2222-4222-8222-222222222201",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      name: "Dosa & Uttapam Treat",
      display_order: 1,
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      name: "Mumbai's Favourite",
      display_order: 2,
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      name: "Hot Beverages",
      display_order: 3,
    },
  ],
  items: [
    {
      id: "11111111-1111-4111-8111-111111111101",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      category_id: "22222222-2222-4222-8222-222222222201",
      name: "Masala Dosa",
      description:
        "Crisp golden dosa stuffed with spiced potato bhaji, sambar & chutneys",
      price_label: "80",
      dietary_tag: "veg",
      is_popular: true,
      image_url: "/images/apnaa/masala-dosa.jpg",
      is_active: true,
      display_order: 1,
    },
    {
      id: "11111111-1111-4111-8111-111111111102",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      category_id: "22222222-2222-4222-8222-222222222201",
      name: "Mysore Masala Dosa",
      description: "Spicy Mysore chutney spread inside a crisp masala dosa",
      price_label: "120",
      dietary_tag: "veg",
      is_popular: true,
      image_url: null,
      is_active: true,
      display_order: 2,
    },
    {
      id: "11111111-1111-4111-8111-111111111103",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      category_id: "22222222-2222-4222-8222-222222222202",
      name: "Pav Bhaji",
      description:
        "Slow-simmered mixed vegetable bhaji finished with Amul butter & toasted pav",
      price_label: "160",
      dietary_tag: "veg",
      is_popular: true,
      image_url: "/images/apnaa/pav-bhaji.jpg",
      is_active: true,
      display_order: 1,
    },
    {
      id: "11111111-1111-4111-8111-111111111104",
      restaurant_id: "00000000-0000-4000-8000-000000000001",
      category_id: "22222222-2222-4222-8222-222222222203",
      name: "Filter Coffee",
      description: "Traditional frothy South Indian filter coffee",
      price_label: "40",
      dietary_tag: "veg",
      is_popular: false,
      image_url: "/images/apnaa/filter-coffee.jpg",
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
