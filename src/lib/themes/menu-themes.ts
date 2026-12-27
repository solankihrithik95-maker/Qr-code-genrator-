import type { MenuThemePreset, RestaurantThemeConfig } from "@/types/domain";

export interface ResolvedMenuTheme {
  id: MenuThemePreset;
  name: string;
  description: string;
  canvasBg: string;
  surfaceBg: string;
  cardAltBg: string;
  primaryHex: string;
  primaryText: string;
  accentHex: string;
  inkHex: string;
  mutedHex: string;
  borderHex: string;
  badgeBg: string;
  badgeText: string;
}

export const MENU_THEME_PRESETS: Record<MenuThemePreset, ResolvedMenuTheme> = {
  default: {
    id: "default",
    name: "Motive Terracotta (Warm Light)",
    description: "Clean warm-cream menu cards with terracotta accents.",
    canvasBg: "#FAF7F2",
    surfaceBg: "#FFFFFF",
    cardAltBg: "#F3EDE3",
    primaryHex: "#C84B1E",
    primaryText: "#FFFFFF",
    accentHex: "#B45309",
    inkHex: "#1F1916",
    mutedHex: "#6D6056",
    borderHex: "#E5DDD0",
    badgeBg: "#FDECE6",
    badgeText: "#9E3612",
  },
  mustard_green: {
    id: "mustard_green",
    name: "Golden Mustard & Forest Green",
    description:
      "Classic South-Indian & Mumbai fast-food card look (Signature Apnaa Thhikaanaa theme).",
    canvasBg: "#F6CE18",
    surfaceBg: "#FFFDF2",
    cardAltBg: "#FEF0A1",
    primaryHex: "#0A5C2B",
    primaryText: "#FFFFFF",
    accentHex: "#D94E1F",
    inkHex: "#132016",
    mutedHex: "#3C4C3E",
    borderHex: "#D8AD0B",
    badgeBg: "#0A5C2B",
    badgeText: "#FFFFFF",
  },
  espresso_gold: {
    id: "espresso_gold",
    name: "Espresso & Warm Gold Café",
    description: "Artisanal café & bakery palette with espresso bars and gold highlights.",
    canvasBg: "#F8F3EC",
    surfaceBg: "#FFFFFF",
    cardAltBg: "#EFE6D8",
    primaryHex: "#2B2118",
    primaryText: "#FFF9EE",
    accentHex: "#B97316",
    inkHex: "#211913",
    mutedHex: "#6A5C4E",
    borderHex: "#E2D6C5",
    badgeBg: "#F7EBD5",
    badgeText: "#8E520A",
  },
  royal_maroon: {
    id: "royal_maroon",
    name: "Royal Maroon & Saffron",
    description: "Traditional Indian sweets, chaat, and family dining palette.",
    canvasBg: "#FFF7F2",
    surfaceBg: "#FFFFFF",
    cardAltBg: "#FDEBE2",
    primaryHex: "#7A1C1C",
    primaryText: "#FFFFFF",
    accentHex: "#C2410C",
    inkHex: "#271414",
    mutedHex: "#715656",
    borderHex: "#EED5CA",
    badgeBg: "#FEE6DC",
    badgeText: "#7A1C1C",
  },
  botanical_mint: {
    id: "botanical_mint",
    name: "Fresh Botanical Mint & Slate",
    description: "Crisp modern theme suited to juice bars, healthy kitchens, or salons.",
    canvasBg: "#F2FAF6",
    surfaceBg: "#FFFFFF",
    cardAltBg: "#E3F4EB",
    primaryHex: "#0F5132",
    primaryText: "#FFFFFF",
    accentHex: "#15803D",
    inkHex: "#0F241A",
    mutedHex: "#4B6759",
    borderHex: "#CBE6D8",
    badgeBg: "#DCFCE7",
    badgeText: "#14532D",
  },
};

export function resolveRestaurantMenuTheme(
  preset?: MenuThemePreset | string | null,
  config?: RestaurantThemeConfig | null,
): ResolvedMenuTheme {
  const safePreset: MenuThemePreset =
    preset && preset in MENU_THEME_PRESETS
      ? (preset as MenuThemePreset)
      : "default";

  const base = MENU_THEME_PRESETS[safePreset];
  if (!config) return base;

  return {
    ...base,
    canvasBg: isSafeHex(config.canvasBg) ? config.canvasBg : base.canvasBg,
    primaryHex: isSafeHex(config.primaryHex)
      ? config.primaryHex
      : base.primaryHex,
    accentHex: isSafeHex(config.accentHex) ? config.accentHex : base.accentHex,
  };
}

function isSafeHex(val?: string | null): val is string {
  return Boolean(val && /^#[0-9A-Fa-f]{6}$/.test(val.trim()));
}

export function formatPriceDisplay(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(mrp|free|custom)/i.test(trimmed)) return trimmed.toUpperCase();
  if (trimmed.startsWith("₹") || trimmed.startsWith("Rs")) return trimmed;
  if (/^\d/.test(trimmed)) return `₹${trimmed}`;
  return trimmed;
}
