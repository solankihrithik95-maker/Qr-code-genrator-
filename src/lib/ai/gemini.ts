import { GoogleGenAI } from "@google/genai";
import { isPublicGeminiEnabled } from "@/lib/env";
import type { GenerationSource } from "@/types/domain";
import { generateFallbackDraft } from "./fallback-generator";
import {
  buildReviewSystemInstruction,
  buildReviewUserPrompt,
  type DraftGenerationInput,
} from "./prompts";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TIMEOUT_MS = 4500;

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

  // No guest note or highlights -> never invent text (dishes alone are not sentiment)
  const hasNote = Boolean(input.experienceNote?.trim());
  const hasHighlights = Boolean(input.highlightIds?.length);
  if (!hasNote && !hasHighlights) {
    return {
      draftText: "",
      generationSource: "fallback",
    };
  }

  // Public Gemini transmission defaults OFF unless explicitly permitted & enabled
  if (!isPublicGeminiEnabled()) {
    return {
      draftText: generateFallbackDraft(input),
      generationSource: "fallback",
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      draftText: generateFallbackDraft(input),
      generationSource: "fallback",
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: buildReviewUserPrompt(input),
      config: {
        abortSignal: controller.signal,
        systemInstruction: buildReviewSystemInstruction(),
        temperature: 0.75,
        maxOutputTokens: 280,
      },
    });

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
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? String((err as { status?: unknown }).status)
        : "error";
    console.warn(`Gemini draft fallback triggered (${status}).`);
    return {
      draftText: generateFallbackDraft(input),
      generationSource: "fallback",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
