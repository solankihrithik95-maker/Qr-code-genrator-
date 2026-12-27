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

export const QR_PLACEMENT_SOURCES = [
  "counter",
  "table",
  "receipt",
  "unknown",
] as const;
export type QrPlacementSource = (typeof QR_PLACEMENT_SOURCES)[number];

export const QR_FLOW_MODES = ["direct", "assisted"] as const;
export type QrFlowMode = (typeof QR_FLOW_MODES)[number];

export const THEME_PRESET_IDS = [
  "default",
  "mustard_green",
  "espresso_gold",
  "royal_maroon",
  "botanical_mint",
] as const;
export type MenuThemePreset = (typeof THEME_PRESET_IDS)[number];

export const DIETARY_TAGS = [
  "veg",
  "jain",
  "egg",
  "non_veg",
  "none",
] as const;
export type DietaryTag = (typeof DIETARY_TAGS)[number];

export interface RestaurantThemeConfig {
  canvasBg?: string | null;
  primaryHex?: string | null;
  accentHex?: string | null;
  managedBy?: string | null;
  subtitleBadge?: string | null;
  deliveryLabel?: string | null;
  itemTerm?: "dishes" | "services" | null;
  heroImages?: string[] | null;
}

export function normalizeQrSource(raw?: string | null): QrPlacementSource {
  if (!raw || typeof raw !== "string") return "unknown";
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === "counter" ||
    normalized === "table" ||
    normalized === "receipt"
  ) {
    return normalized;
  }
  return "unknown";
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  description: string | null;
  google_review_url: string;
  default_language: ReviewLanguage;
  public_enabled?: boolean;
  paused_at?: string | null;
  theme_preset?: MenuThemePreset;
  theme_config?: RestaurantThemeConfig | null;
  phone?: string | null;
  address?: string | null;
  timings?: string | null;
  highlights_badges?: string[] | null;
  footer_notes?: string[] | null;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  restaurant_id: string;
  role: AdminRole;
  is_active?: boolean;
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
  price_label?: string | null;
  dietary_tag?: DietaryTag | null;
  is_popular?: boolean;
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
  source?: QrPlacementSource;
  flow_mode?: QrFlowMode | null;
  client_event_id?: string | null;
  created_at: string;
}

export interface PublicRestaurantData {
  restaurant: Pick<
    Restaurant,
    | "id"
    | "name"
    | "slug"
    | "logo_url"
    | "description"
    | "google_review_url"
    | "default_language"
    | "public_enabled"
    | "theme_preset"
    | "theme_config"
    | "phone"
    | "address"
    | "timings"
    | "highlights_badges"
    | "footer_notes"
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
