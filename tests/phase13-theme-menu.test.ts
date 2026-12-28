import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  getPhotoCreditsForItems,
  isIllustrativeMenuPhoto,
} from "@/lib/data/photo-credits";
import {
  formatPriceDisplay,
  MENU_THEME_PRESETS,
  resolveRestaurantMenuTheme,
} from "@/lib/themes/menu-themes";
import { parseBulkMenuLinesWithPrices } from "@/lib/utils/menu-bulk";
import { menuItemSchema, restaurantProfileSchema } from "@/lib/validators/restaurant";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("Phase 13: Custom Menu Themes, Pricing Bar & Full Apnaa Thhikaanaa Seed", () => {
  it("resolves theme presets and ignores malformed custom hex overrides safely", () => {
    const mustard = resolveRestaurantMenuTheme("mustard_green");
    expect(mustard.canvasBg).toBe("#F6CE18");
    expect(mustard.primaryHex).toBe("#0A5C2B");

    const custom = resolveRestaurantMenuTheme("mustard_green", {
      primaryHex: "#14532D",
      canvasBg: "not-a-color",
    });
    expect(custom.primaryHex).toBe("#14532D");
    expect(custom.canvasBg).toBe(MENU_THEME_PRESETS.mustard_green.canvasBg);
  });

  it("formats rupee and MRP prices accurately for menu cards", () => {
    expect(formatPriceDisplay("80")).toBe("₹80");
    expect(formatPriceDisplay("₹160")).toBe("₹160");
    expect(formatPriceDisplay("mrp")).toBe("MRP");
    expect(formatPriceDisplay("  ")).toBeNull();
  });

  it("parses bulk dishes with prices and descriptions cleanly", () => {
    const parsed = parseBulkMenuLinesWithPrices(
      "Masala Dosa | 80 | Crisp golden dosa\nSoft Drinks | MRP\nFilter Coffee | Hot South Indian coffee\nPlain Upma",
    );
    expect(parsed).toEqual([
      {
        name: "Masala Dosa",
        price_label: "80",
        description: "Crisp golden dosa",
      },
      { name: "Soft Drinks", price_label: "MRP", description: null },
      {
        name: "Filter Coffee",
        price_label: null,
        description: "Hot South Indian coffee",
      },
      { name: "Plain Upma", price_label: null, description: null },
    ]);
  });

  it("validates theme presets, item pricing fields, and Apnaa seed coverage", () => {
    const profile = restaurantProfileSchema.parse({
      name: "Apnaa Thhikaanaa",
      slug: "apnaa-thhikaanaa",
      google_review_url: "https://g.page/r/CeMBa4QMhN3gEAI/review",
      theme_preset: "mustard_green",
      phone: "8591604747",
      highlights_badges: ["Pure Veg", "Jain Food Available"],
    });
    expect(profile.theme_preset).toBe("mustard_green");

    const dish = menuItemSchema.parse({
      name: "Jain Pav Bhaji",
      price_label: "170",
      dietary_tag: "jain",
      is_popular: true,
    });
    expect(dish.dietary_tag).toBe("jain");
    expect(dish.is_popular).toBe(true);

    const migration008 = fs.readFileSync(
      path.join(
        ROOT,
        "supabase/migrations/008_custom_themes_and_menu_pricing.sql",
      ),
      "utf8",
    );
    expect(migration008).toContain("ADD COLUMN IF NOT EXISTS theme_preset");
    expect(migration008).toContain("ADD COLUMN IF NOT EXISTS price_label");

    const fullSeed = fs.readFileSync(
      path.join(ROOT, "supabase/seed_apnaa_thhikaanaa_full_menu.sql"),
      "utf8",
    );
    expect(fullSeed).toContain("Masala Dosa");
    expect(fullSeed).toContain("Pav Bhaji");
    expect(fullSeed).toContain("Ukadiche Modak Ice Cream");
    expect(fullSeed).toContain("mustard_green");
    expect(fullSeed).toContain("08:00 AM to 11:30 PM");
    expect(fullSeed).toContain("/images/apnaa/masala-dosa.jpg");

    const itemRows = Array.from(
      fullSeed.matchAll(/^\s*\(v_restaurant_id,\s*v_[a-z_]+,/gm),
    );
    const dishImages = Array.from(
      fullSeed.matchAll(
        /^\s*\(v_restaurant_id,\s*v_[a-z_]+,.*'\/images\/apnaa\/([^']+\.jpg)'/gm,
      ),
    );
    const cartoonSvgItems = Array.from(
      fullSeed.matchAll(
        /^\s*\(v_restaurant_id,\s*v_[a-z_]+,.*'\/images\/apnaa\/[^']+\.svg'/gm,
      ),
    );
    expect(itemRows.length).toBe(208);
    expect(dishImages.length).toBe(63);
    expect(cartoonSvgItems.length).toBe(0);
    expect(fullSeed).toContain("'Upma', '60', 'veg', false, '/images/apnaa/upma.jpg'");
    expect(fullSeed).toContain(
      "'Pineapple Sheera', '60', 'veg', false, '/images/apnaa/pineapple-sheera.jpg'",
    );
    expect(fullSeed).toContain("'Royal Falooda', '180', 'veg', '/images/apnaa/royal-falooda.jpg'");

    for (const match of dishImages) {
      const filePath = path.join(ROOT, "public/images/apnaa", match[1]);
      expect(fs.existsSync(filePath)).toBe(true);
    }

    const credits = getPhotoCreditsForItems(["/images/apnaa/upma.jpg"]);
    expect(credits).toHaveLength(1);
    expect(credits[0].license).toContain("CC BY");

    expect(isIllustrativeMenuPhoto("/images/apnaa/upma.jpg")).toBe(true);
    expect(isIllustrativeMenuPhoto("/images/apnaa/logo.svg")).toBe(false);
    expect(
      isIllustrativeMenuPhoto(
        "https://zgwowefmatxwxhwtbaun.supabase.co/storage/v1/object/public/restaurant-assets/custom.jpg",
      ),
    ).toBe(false);
  });
});
