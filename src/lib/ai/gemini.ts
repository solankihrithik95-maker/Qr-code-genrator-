import { GoogleGenAI } from "@google/genai";
import type { GenerationSource } from "@/types/domain";
import { generateFallbackDraft } from "./fallback-generator";
import {
  buildReviewSystemInstruction,
  buildReviewUserPrompt,
  type DraftGenerationInput,
} from "./prompts";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TIMEOUT_MS = 4500;

function isUsableApiKey(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return Boolean(trimmed) && !trimmed.startsWith("your-");
}

function cleanGeneratedText(raw: string): string {
  return raw
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/\s+\n/g, "\n")
    .trim();
}

export async function generateReviewDraft(
  input: DraftGenerationInput,
): Promise<{ draftText: string; generationSource: GenerationSource }> {
  if (typeof window !== "undefined") {
    throw new Error("generateReviewDraft must only run on the server.");
  }

  // No guest note or highlights -> no AI call (dishes alone do not express sentiment)
  const hasNote = Boolean(input.experienceNote?.trim());
  const hasHighlights = Boolean(input.highlightIds?.length);
  if (!hasNote && !hasHighlights) {
    return {
      draftText: "",
      generationSource: "fallback",
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isUsableApiKey(apiKey)) {
    return {
      draftText: generateFallbackDraft(input),
      generationSource: "fallback",
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: buildReviewUserPrompt(input),
        config: {
          systemInstruction: buildReviewSystemInstruction(),
          temperature: 0.75,
          maxOutputTokens: 280,
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Gemini request timeout")), GEMINI_TIMEOUT_MS),
      ),
    ]);

    const cleaned = cleanGeneratedText(response.text ?? "");
    if (!cleaned) {
      return {
        draftText: generateFallbackDraft(input),
        generationSource: "fallback",
      };
    }

    return {
      draftText: cleaned,
      generationSource: "gemini",
    };
  } catch (err) {
    console.warn("Gemini generation unavailable, using grounded fallback:", err);
    return {
      draftText: generateFallbackDraft(input),
      generationSource: "fallback",
    };
  }
}
