import { describe, expect, it } from "vitest";
import { validateGoogleReviewUrl } from "@/lib/validators/google-url";
import { normalizeSlug, validateSlug } from "@/lib/utils/slug";
import {
  menuCategorySchema,
  menuItemSchema,
  restaurantProfileSchema,
} from "@/lib/validators/restaurant";
import {
  generateReviewRequestSchema,
  qrEventRequestSchema,
} from "@/lib/validators/review";

describe("Phase 1: Slug & URL Validators", () => {
  it("normalizes and validates restaurant slugs safely", () => {
    expect(normalizeSlug("Apnaa Thhikaanaa!")).toBe("apnaa-thhikaanaa");
    expect(normalizeSlug("  Vasant Sagar's Kitchen  ")).toBe(
      "vasant-sagars-kitchen",
    );
    expect(validateSlug("apnaa-thhikaanaa").valid).toBe(true);
    expect(validateSlug("dashboard").valid).toBe(false);
    expect(validateSlug("a").valid).toBe(false);
    expect(validateSlug("bad--slug").valid).toBe(false);
  });

  it("accepts valid HTTPS Google review & Maps URLs", () => {
    expect(
      validateGoogleReviewUrl("https://g.page/r/CAbCdEfGhIjK/review").valid,
    ).toBe(true);
    expect(
      validateGoogleReviewUrl(
        "https://search.google.com/local/writereview?placeid=ChIJMwtqhnkew4kRxIvTG6tq-Oo",
      ).valid,
    ).toBe(true);
    expect(
      validateGoogleReviewUrl("https://maps.app.goo.gl/XyZ12345").valid,
    ).toBe(true);
    expect(
      validateGoogleReviewUrl(
        "https://www.google.com/maps/place/Apnaa+Thhikaanaa",
      ).valid,
    ).toBe(true);
  });

  it("rejects non-Google, insecure HTTP, or malformed URLs", () => {
    expect(validateGoogleReviewUrl("https://evil.example.com/review").valid).toBe(
      false,
    );
    expect(validateGoogleReviewUrl("javascript:alert(1)").valid).toBe(false);
    expect(validateGoogleReviewUrl("http://g.page/r/abc/review").valid).toBe(
      false,
    );
    expect(validateGoogleReviewUrl("").valid).toBe(false);
  });
});

describe("Phase 1: Zod Domain Schemas", () => {
  it("validates and normalizes restaurant profile input", () => {
    const parsed = restaurantProfileSchema.parse({
      name: "Apnaa Thhikaanaa",
      slug: "Apnaa Thhikaanaa",
      description: "South Indian, Pav Bhaji & Indo-Chinese",
      google_review_url: "https://g.page/r/AbCdEfGhIjKl/review",
      default_language: "hinglish",
    });

    expect(parsed.slug).toBe("apnaa-thhikaanaa");
    expect(parsed.default_language).toBe("hinglish");
  });

  it("validates menu category & item payloads", () => {
    const category = menuCategorySchema.parse({
      name: "South Indian Specials",
      display_order: "1",
    });
    expect(category.display_order).toBe(1);

    const item = menuItemSchema.parse({
      name: "Masala Dosa",
      description: "Crisp dosa with potato masala and sambar",
      is_active: true,
    });
    expect(item.name).toBe("Masala Dosa");
    expect(item.category_id).toBeNull();
  });

  it("validates review generation & QR event requests", () => {
    const reqWithNote = generateReviewRequestSchema.parse({
      restaurantSlug: "apnaa-thhikaanaa",
      selectedItemIds: [],
      language: "hindi",
      experienceNote: "Dosa crispy tha, chutney watery thi",
    });
    expect(reqWithNote.language).toBe("hindi");
    expect(reqWithNote.style).toBe("short");
    expect(reqWithNote.experienceNote).toBe(
      "Dosa crispy tha, chutney watery thi",
    );

    const reqWithHighlights = generateReviewRequestSchema.parse({
      restaurantSlug: "treat-adda",
      selectedItemIds: [],
      language: "hinglish",
      highlightIds: ["good_taste", "quick_service"],
    });
    expect(reqWithHighlights.highlightIds).toEqual([
      "good_taste",
      "quick_service",
    ]);

    const blankReq = generateReviewRequestSchema.safeParse({
      restaurantSlug: "apnaa-thhikaanaa",
      selectedItemIds: [],
      language: "english",
      experienceNote: "   ",
    });
    expect(blankReq.success).toBe(false);

    const missingNoteAndHighlights = generateReviewRequestSchema.safeParse({
      restaurantSlug: "apnaa-thhikaanaa",
      selectedItemIds: [],
      language: "english",
    });
    expect(missingNoteAndHighlights.success).toBe(false);

    const ev = qrEventRequestSchema.parse({
      restaurantSlug: "apnaa-thhikaanaa",
      eventType: "review_copied",
      source: "counter",
      flowMode: "assisted",
      clientEventId: "00000000-0000-4000-8000-000000000011",
      sessionId: "00000000-0000-4000-8000-000000000010",
      language: "hinglish",
    });
    expect(ev.eventType).toBe("review_copied");
    expect(ev.source).toBe("counter");
    expect(ev.flowMode).toBe("assisted");
    expect(ev.language).toBe("hinglish");
  });
});
