import { describe, expect, it } from "vitest";
import { POST as generateReviewPost } from "@/app/api/reviews/generate/route";
import { generateFallbackDraft } from "@/lib/ai/fallback-generator";
import { generateReviewDraft } from "@/lib/ai/gemini";
import {
  buildReviewSystemInstruction,
  buildReviewUserPrompt,
} from "@/lib/ai/prompts";
import { FIXTURE_PUBLIC_RESTAURANT } from "@/lib/fixtures/demo-restaurant";
import { REVIEW_LANGUAGES } from "@/types/domain";

const UNGROUNDED_PRAISE_WORDS = [
  "delicious",
  "amazing",
  "best",
  "5 star",
  "five star",
  "outstanding",
  "polite staff",
  "great ambience",
  "everything i wanted to share",
];

describe("Phase 6: Grounded Review Draft Generation", () => {
  it("enforces anti-fabrication and mixed-feedback preservation rules in prompts", () => {
    const sys = buildReviewSystemInstruction();
    expect(sys).toContain("NEVER invent");
    expect(sys).toContain("Keep both praise AND criticisms intact");

    const userPrompt = buildReviewUserPrompt({
      restaurantName: "Apnaa Thhikaanaa",
      dishNames: ["Masala Dosa"],
      language: "hinglish",
      style: "short",
      experienceNote: "Dosa crispy tha, chutney watery thi",
    });
    expect(userPrompt).toContain("Apnaa Thhikaanaa");
    expect(userPrompt).toContain("Masala Dosa");
    expect(userPrompt).toContain("Dosa crispy tha, chutney watery thi");
    expect(userPrompt).toContain("positive or critical");
  });

  it("generates nothing when guest note is blank even if a dish is selected", async () => {
    expect(
      generateFallbackDraft({
        restaurantName: "Apnaa Thhikaanaa",
        dishNames: ["Masala Dosa"],
        language: "english",
        style: "short",
      }),
    ).toBe("");

    expect(
      generateFallbackDraft({
        restaurantName: "Apnaa Thhikaanaa",
        dishNames: ["Masala Dosa"],
        language: "hinglish",
        style: "short",
        experienceNote: "   ",
      }),
    ).toBe("");

    const aiResult = await generateReviewDraft({
      restaurantName: "Apnaa Thhikaanaa",
      dishNames: ["Masala Dosa"],
      language: "english",
      style: "short",
      experienceNote: "",
    });
    expect(aiResult.draftText).toBe("");
    expect(aiResult.generationSource).toBe("fallback");
  });

  it("preserves mixed positive and critical feedback across all languages without inventing praise", () => {
    const mixedNote = "Dosa crispy tha, chutney watery thi";

    for (const language of REVIEW_LANGUAGES) {
      const draft = generateFallbackDraft({
        restaurantName: "Apnaa Thhikaanaa",
        dishNames: ["Masala Dosa"],
        language,
        style: "short",
        experienceNote: mixedNote,
      });

      expect(draft).toContain("Apnaa Thhikaanaa");
      expect(draft).toContain("Masala Dosa");
      expect(draft).toContain("Dosa crispy tha");
      expect(draft).toContain("chutney watery thi");

      const lowered = draft.toLowerCase();
      for (const forbidden of UNGROUNDED_PRAISE_WORDS) {
        expect(lowered).not.toContain(forbidden);
      }
    }
  });

  it("handles zero selected dishes cleanly when a guest note is given", () => {
    const draft = generateFallbackDraft({
      restaurantName: "Apnaa Thhikaanaa",
      dishNames: [],
      language: "english",
      style: "short",
      experienceNote: "Clean seating and quick billing",
    });

    expect(draft).toContain("Apnaa Thhikaanaa");
    expect(draft).toContain("Clean seating and quick billing.");
  });

  it("falls back seamlessly when GEMINI_API_KEY is unset or placeholder", async () => {
    const original = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "your-gemini-api-key";

    const result = await generateReviewDraft({
      restaurantName: "Apnaa Thhikaanaa",
      dishNames: ["Masala Dosa"],
      language: "english",
      style: "short",
      experienceNote: "Crisp dosa, quick lunch",
    });

    expect(result.generationSource).toBe("fallback");
    expect(result.draftText).toContain("Masala Dosa");
    expect(result.draftText).toContain("Crisp dosa, quick lunch");

    if (original !== undefined) {
      process.env.GEMINI_API_KEY = original;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  });

  it("rejects blank notes with HTTP 400 and supports grounded fixture drafts in route handler", async () => {
    const origFixtures = process.env.QR_USE_FIXTURES;
    const origGemini = process.env.GEMINI_API_KEY;
    process.env.QR_USE_FIXTURES = "1";
    process.env.GEMINI_API_KEY = "your-gemini-api-key";

    try {
      const dishId = FIXTURE_PUBLIC_RESTAURANT.items[0]!.id;

      const blankRes = await generateReviewPost(
        new Request("http://localhost/api/reviews/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restaurantSlug: "apnaa-thhikaanaa",
            selectedItemIds: [dishId],
            language: "hinglish",
            experienceNote: "",
          }),
        }),
      );
      expect(blankRes.status).toBe(400);

      const mixedRes = await generateReviewPost(
        new Request("http://localhost/api/reviews/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restaurantSlug: "apnaa-thhikaanaa",
            selectedItemIds: [dishId],
            language: "hinglish",
            experienceNote: "Dosa crispy tha, chutney watery thi",
          }),
        }),
      );
      expect(mixedRes.status).toBe(200);
      const mixedPayload = (await mixedRes.json()) as {
        ok: boolean;
        draftText: string;
        fixture?: boolean;
      };
      expect(mixedPayload.ok).toBe(true);
      expect(mixedPayload.fixture).toBe(true);
      expect(mixedPayload.draftText).toContain("Dosa crispy tha");
      expect(mixedPayload.draftText).toContain("chutney watery thi");
    } finally {
      if (origFixtures !== undefined) {
        process.env.QR_USE_FIXTURES = origFixtures;
      } else {
        delete process.env.QR_USE_FIXTURES;
      }
      if (origGemini !== undefined) {
        process.env.GEMINI_API_KEY = origGemini;
      } else {
        delete process.env.GEMINI_API_KEY;
      }
    }
  });
});
