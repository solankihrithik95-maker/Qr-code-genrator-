export const REVIEW_LANGUAGES = ["english", "hindi", "hinglish"] as const;
export type ReviewLanguage = (typeof REVIEW_LANGUAGES)[number];

export const REVIEW_STYLES = ["short", "natural", "detailed"] as const;
export type ReviewStyle = (typeof REVIEW_STYLES)[number];

export const ADMIN_ROLES = ["owner", "manager", "staff"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const GENERATION_SOURCES = ["gemini", "fallback"] as const;
export type GenerationSource = (typeof GENERATION_SOURCES)[number];

export const QR_EVENT_TYPES = [
  "qr_scan",
  "review_copied",
  "google_link_opened",
] as const;
export type QrEventType = (typeof QR_EVENT_TYPES)[number];

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  description: string | null;
  google_review_url: string;
  default_language: ReviewLanguage;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  restaurant_id: string;
  role: AdminRole;
  created_at: string;
}

export interface MenuCategory {
  id: string;
  restaurant_id: string;
  name: string;
  display_order: number;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  display_order: number;
}

export interface SelectedMenuItemSnapshot {
  id: string;
  name: string;
}

export interface ReviewSession {
  id: string;
  restaurant_id: string;
  selected_items: SelectedMenuItemSnapshot[];
  language: ReviewLanguage;
  created_at: string;
}

export interface ReviewDraft {
  id: string;
  restaurant_id: string;
  session_id: string;
  draft_text: string;
  style: ReviewStyle;
  generation_source: GenerationSource;
  created_at: string;
}

export interface QrEvent {
  id: string;
  restaurant_id: string;
  event_type: QrEventType;
  created_at: string;
}

export interface PublicRestaurantData {
  restaurant: Pick<
    Restaurant,
    "id" | "name" | "slug" | "logo_url" | "description" | "google_review_url" | "default_language"
  >;
  categories: MenuCategory[];
  items: MenuItem[];
}

export const LANGUAGE_LABELS: Record<ReviewLanguage, string> = {
  english: "English",
  hindi: "हिन्दी (Hindi)",
  hinglish: "Hinglish",
};

export const STYLE_LABELS: Record<
  ReviewStyle,
  { label: string; hint: string }
> = {
  short: { label: "Short", hint: "1–2 crisp sentences" },
  natural: { label: "Natural", hint: "Balanced, conversational" },
  detailed: { label: "Detailed", hint: "Thoughtful & descriptive" },
};
