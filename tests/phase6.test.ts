import { describe, expect, it } from "vitest";
import { generateFallbackDraft } from "@/lib/ai/fallback-generator";
import { generateReviewDraft } from "@/lib/ai/gemini";
import {
  buildReviewSystemInstruction,
  buildReviewUserPrompt,
} from "@/lib/ai/prompts";
import { REVIEW_LANGUAGES, REVIEW_STYLES } from "@/types/domain";

const UNGROUNDED_PRAISE_WORDS = [
  "delicious",
  "amazing",
  "best",
  "5 star",
  "five star",
  "outstanding",
  "polite staff",
  "great ambience",
];

describe("Phase 6: Grounded Review Draft Generation", () => {
  it("enforces strict anti-fabrication rules in system instructions", () => {
    const sys = buildReviewSystemInstruction();
    expect(sys).toContain("NEVER invent food quality");
    expect(sys).toContain("neutral and factual");

    const userPrompt = buildReviewUserPrompt({
      restaurantName: "Apnaa Thhikaanaa",
      dishNames: ["Masala Dosa", "Filter Coffee"],
      language: "hinglish",
      style: "natural",
    });
    expect(userPrompt).toContain("Apnaa Thhikaanaa");
    expect(userPrompt).toContain("Masala Dosa, Filter Coffee");
    expect(userPrompt).toContain("None provided");
  });

  it("generates neutral, grounded fallback drafts across all languages and styles without inventing praise", () => {
    for (const language of REVIEW_LANGUAGES) {
      for (const style of REVIEW_STYLES) {
        const draft = generateFallbackDraft({
          restaurantName: "Apnaa Thhikaanaa",
          dishNames: ["Masala Dosa", "Butter Pav Bhaji"],
          language,
          style,
        });

        expect(draft.length).toBeGreaterThan(10);
        expect(draft).toContain("Apnaa Thhikaanaa");
        expect(draft).toContain("Masala Dosa");

        const lowered = draft.toLowerCase();
        for (const forbidden of UNGROUNDED_PRAISE_WORDS) {
          expect(lowered).not.toContain(forbidden);
        }
      }
    }
  });

  it("handles zero dishes and preserves explicit customer notes cleanly", () => {
    const neutral = generateFallbackDraft({
      restaurantName: "Apnaa Thhikaanaa",
      dishNames: [],
      language: "english",
      style: "short",
    });
    expect(neutral).toBe("Visited Apnaa Thhikaanaa today.");

    const withNote = generateFallbackDraft({
      restaurantName: "Apnaa Thhikaanaa",
      dishNames: ["Idli Vada Sambar"],
      language: "english",
      style: "natural",
      experienceNote: "Hot sambar and quick lunch",
    });
    expect(withNote).toContain("Idli Vada Sambar");
    expect(withNote).toContain("Hot sambar and quick lunch");
  });

  it("falls back seamlessly when GEMINI_API_KEY is unset or placeholder", async () => {
    const original = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "your-gemini-api-key";

    const result = await generateReviewDraft({
      restaurantName: "Apnaa Thhikaanaa",
      dishNames: ["Masala Dosa"],
      language: "english",
      style: "short",
    });

    expect(result.generationSource).toBe("fallback");
    expect(result.draftText).toContain("Masala Dosa");

    if (original !== undefined) {
      process.env.GEMINI_API_KEY = original;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  });
});
