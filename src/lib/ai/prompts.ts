import { describeHighlightsForPrompt } from "@/lib/reviews/instant-draft";
import type { ExperienceHighlightId } from "@/lib/reviews/highlights";
import type { ReviewLanguage, ReviewStyle } from "@/types/domain";

export interface DraftGenerationInput {
  restaurantName: string;
  dishNames: string[];
  language: ReviewLanguage;
  style: ReviewStyle;
  highlightIds?: ExperienceHighlightId[];
  experienceNote?: string;
}

const LANGUAGE_GUIDANCE: Record<ReviewLanguage, string> = {
  english: "Write in clear, natural everyday English.",
  hindi:
    "Write in natural, everyday Hindi using Devanagari script (हिन्दी). Avoid overly formal or textbook Sanskritized Hindi.",
  hinglish:
    "Write in natural, everyday Hinglish (casual Romanized Hindi mixed with English, as an Indian diner writes on Google Maps).",
};

const STYLE_GUIDANCE: Record<ReviewStyle, string> = {
  short:
    "Keep it to 1–2 concise sentences (under 40 words) preserving every point from the guest's note and selected highlights cleanly.",
  natural:
    "Keep it to 1–2 crisp, conversational sentences without padding or extra filler.",
  detailed:
    "Keep it concise and direct, staying strictly within what the guest shared without padding.",
};

const VARIATION_ANGLES = [
  "Start directly with the dish/experience, then mention the restaurant naturally.",
  "Lead with a casual visit mention at the restaurant, then fold in the guest's exact points.",
  "Keep the sentence order compact and conversational without repeating standard openings.",
] as const;

export function buildReviewSystemInstruction(): string {
  return [
    "You format honest, realistic Google review drafts for restaurant diners.",
    "STRICT GROUNDING RULES:",
    "1. Use ONLY the restaurant name, the customer-selected dishes (if any), the customer-tapped highlights (if any), and the customer's explicit experience note. If selected dishes are listed, mention all of them naturally.",
    "2. PRESERVE EVERY CUSTOMER POINT VERBATIM IN MEANING: Keep both praise AND criticisms intact. For example, if the guest wrote 'Dosa crispy tha, chutney watery thi', the output MUST include BOTH points faithfully. NEVER delete, soften, spin, or contradict negative feedback.",
    "3. NEVER invent taste, quality, freshness, service speed, wait times, staff names, cleanliness, ambience, value, or star ratings—and NEVER exaggerate mild words with boosters like 'amazing', 'best', 'sach mein bohot', or 'ekdum' unless the customer wrote them.",
    "4. Vary sentence phrasing naturally so repeated drafts do not read like identical copy-paste templates.",
    "5. NEVER add filler closing sentences such as 'That is everything I wanted to share about my visit', slogans, clichés, emojis, hashtags, or quotation marks.",
    "6. Output ONLY the plain editable review text.",
  ].join("\n");
}

export function buildReviewUserPrompt(
  input: DraftGenerationInput,
  angleSeed?: number,
): string {
  const dishesLine =
    input.dishNames.length > 0
      ? `Selected dishes: ${input.dishNames.join(", ")}`
      : "Selected dishes: None selected";

  const highlights = describeHighlightsForPrompt(input.highlightIds ?? []);
  const highlightsLine =
    highlights.length > 0
      ? `Tapped experience highlights: ${highlights.join(", ")}`
      : "Tapped experience highlights: None";

  const trimmedNote = input.experienceNote?.trim() || "None";
  const angleIdx =
    typeof angleSeed === "number"
      ? Math.abs(angleSeed) % VARIATION_ANGLES.length
      : Math.floor(Math.random() * VARIATION_ANGLES.length);

  return [
    `Restaurant: ${input.restaurantName}`,
    dishesLine,
    highlightsLine,
    `Customer experience note (must preserve every detail, positive or critical, without exaggeration): ${trimmedNote}`,
    `Language: ${LANGUAGE_GUIDANCE[input.language]}`,
    `Length & formatting: ${STYLE_GUIDANCE[input.style]}`,
    `Phrasing angle: ${VARIATION_ANGLES[angleIdx]}`,
    "Write one clean, faithful draft following all grounding rules.",
  ].join("\n");
}
