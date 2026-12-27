import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  generateFallbackGooglePost,
  generateFallbackOwnerReply,
  generateGoogleBusinessPost,
  generateOwnerReviewReply,
} from "@/lib/ai/gbp";
import {
  POST_CTAS,
  POST_TOPICS,
  REPLY_TONE_LABELS,
  gbpPostGenerateSchema,
  gbpPostPatchSchema,
  gbpReplyRequestSchema,
} from "@/lib/validators/gbp";
import { REVIEW_LANGUAGES } from "@/types/domain";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("Phase 11: GBP Reply Studio, Post Scheduler & OAuth Legal Pages", () => {
  it("validates GBP reply and post schemas accurately", () => {
    const validReply = gbpReplyRequestSchema.parse({
      customerReview: "Crispy masala dosa and hot sambar!",
      rating: "5",
      tone: "seo",
      language: "hinglish",
    });
    expect(validReply.rating).toBe(5);
    expect(validReply.tone).toBe("seo");

    expect(
      gbpReplyRequestSchema.safeParse({ customerReview: "x" }).success,
    ).toBe(false);

    const postReq = gbpPostGenerateSchema.parse({
      topicType: "OFFER",
      ctaType: "ORDER",
      featuredDish: "Pizza Momo",
      promoAngle: "Open 4 PM to 12 AM",
      language: "english",
      scheduledFor: "",
    });
    expect(postReq.scheduledFor).toBeUndefined();
    expect(postReq.saveToQueue).toBe(true);

    expect(
      gbpPostPatchSchema.safeParse({
        id: "00000000-0000-4000-8000-000000000001",
        status: "published",
      }).success,
    ).toBe(true);

    // Rejects invalid dates and avoids ranking claims in tone copy
    expect(
      gbpPostGenerateSchema.safeParse({
        topicType: "STANDARD",
        scheduledFor: "not-a-real-date",
      }).success,
    ).toBe(false);
    const validDatedPost = gbpPostGenerateSchema.parse({
      topicType: "STANDARD",
      scheduledFor: "2026-12-28T18:30",
    });
    expect(validDatedPost.scheduledFor).toMatch(/^2026-12-28/);
    expect(REPLY_TONE_LABELS.seo.label).toBe("Dish & Locality Context");
  });

  it("generates distinct recovery and SEO replies safely without Gemini key", async () => {
    const original = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "your-gemini-api-key";

    try {
      for (const language of REVIEW_LANGUAGES) {
        const recovery = generateFallbackOwnerReply({
          restaurantName: "Apnaa Thhikaanaa",
          areaHint: "SV Road, Dahisar East",
          dishNames: ["Masala Dosa"],
          customerReview: "Wait time was slow",
          rating: 2,
          tone: "recovery",
          language,
        });
        expect(recovery).toContain("Apnaa Thhikaanaa");
        expect(recovery.toLowerCase()).not.toContain("free dessert");

        const seo = await generateOwnerReviewReply({
          restaurantName: "Apnaa Thhikaanaa",
          areaHint: "SV Road, Dahisar East",
          dishNames: ["Masala Dosa", "Pav Bhaji"],
          customerReview: "Loved the masala dosa!",
          rating: 5,
          tone: "seo",
          language,
        });
        expect(seo.generationSource).toBe("fallback");
        expect(seo.replyText).toContain("Apnaa Thhikaanaa");
      }
    } finally {
      if (original !== undefined) {
        process.env.GEMINI_API_KEY = original;
      } else {
        delete process.env.GEMINI_API_KEY;
      }
    }
  });

  it("generates grounded GBP post drafts across topic types and CTAs", async () => {
    const original = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "your-gemini-api-key";

    try {
      for (const topicType of POST_TOPICS) {
        for (const ctaType of POST_CTAS) {
          const fallbackPost = generateFallbackGooglePost({
            restaurantName: "Treat Adda",
            areaHint: "Near Trimurti Studio, Dahisar East",
            dishNames: ["Pizza Momo"],
            topicType,
            ctaType,
            featuredDish: "Pizza Momo",
            language: "english",
          });
          expect(fallbackPost.headline.length).toBeGreaterThan(4);
          expect(fallbackPost.summary).toContain("Treat Adda");
          expect(fallbackPost.summary).toContain("Pizza Momo");
        }
      }

      const generated = await generateGoogleBusinessPost({
        restaurantName: "Apnaa Thhikaanaa",
        areaHint: "SV Road, Dahisar East",
        dishNames: ["Butter Pav Bhaji"],
        topicType: "STANDARD",
        ctaType: "CALL",
        featuredDish: "Butter Pav Bhaji",
        language: "hinglish",
      });
      expect(generated.generationSource).toBe("fallback");
      expect(generated.summary).toContain("Apnaa Thhikaanaa");
    } finally {
      if (original !== undefined) {
        process.env.GEMINI_API_KEY = original;
      } else {
        delete process.env.GEMINI_API_KEY;
      }
    }
  });

  it("exposes compliant OAuth privacy disclosures and avoids server imports in client GbpStudio", () => {
    const privacySource = fs.readFileSync(
      path.join(ROOT, "src/app/privacy/page.tsx"),
      "utf8",
    );
    expect(privacySource).toContain("business.manage");
    expect(privacySource).toContain("never sell");

    const termsSource = fs.readFileSync(
      path.join(ROOT, "src/app/terms/page.tsx"),
      "utf8",
    );
    expect(termsSource).toContain("Terms of Service");

    const gbpStudioSource = fs.readFileSync(
      path.join(ROOT, "src/components/dashboard/GbpStudio.tsx"),
      "utf8",
    );
    expect(gbpStudioSource).not.toContain("@/lib/ai/");
    expect(gbpStudioSource).toContain("/api/dashboard/gbp/reply");
    expect(gbpStudioSource).toContain("/api/dashboard/gbp/post");
  });
});
