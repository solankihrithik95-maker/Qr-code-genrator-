import type { ReviewLanguage, ReviewStyle } from "@/types/domain";

export interface DraftGenerationInput {
  restaurantName: string;
  dishNames: string[];
  language: ReviewLanguage;
  style: ReviewStyle;
  experienceNote?: string;
}

const LANGUAGE_GUIDANCE: Record<ReviewLanguage, string> = {
  english: "Write in clear, natural everyday English.",
  hindi:
    "Write in natural, everyday Hindi using Devanagari script (हिन्दी). Avoid overly formal or textbook Sanskritized Hindi.",
  hinglish:
    "Write in natural, everyday Hinglish (casual Romanized Hindi mixed with English, as an Indian diner writes on Google Maps, e.g., 'Aaj Apnaa Thhikaanaa visit kiya aur Masala Dosa try kiya').",
};

const STYLE_GUIDANCE: Record<ReviewStyle, string> = {
  short: "Keep it to 1–2 concise sentences (under 35 words).",
  natural: "Keep it to 2–3 natural, conversational sentences (25–55 words).",
  detailed: "Keep it to 3–4 clear, well-paced sentences (45–85 words) without filler.",
};

export function buildReviewSystemInstruction(): string {
  return [
    "You draft honest, realistic Google review starting text for restaurant diners.",
    "STRICT GROUNDING RULES:",
    "1. Use ONLY the restaurant name, the customer-selected dishes, and the customer's explicit experience note.",
    "2. NEVER invent food quality, taste, freshness, service speed, staff behavior, cleanliness, ambience, value for money, or star ratings unless the customer explicitly mentioned them in the experience note.",
    "3. If no experience note is provided, keep the draft completely neutral and factual (for example, stating what was ordered or visited) without claiming it was amazing, delicious, fast, or recommending it.",
    "4. Never add promotional slogans, clichés ('hidden gem', 'culinary delight', 'must-visit'), hashtags, emojis, or quotation marks.",
    "5. Output ONLY the plain review text ready to edit.",
  ].join("\n");
}

export function buildReviewUserPrompt(input: DraftGenerationInput): string {
  const dishesLine =
    input.dishNames.length > 0
      ? `Selected dishes: ${input.dishNames.join(", ")}`
      : "Selected dishes: None specified";

  const noteLine = input.experienceNote?.trim()
    ? `Customer experience note: ${input.experienceNote.trim()}`
    : "Customer experience note: None provided (do NOT invent any opinion, praise, taste, or service details).";

  return [
    `Restaurant: ${input.restaurantName}`,
    dishesLine,
    noteLine,
    `Language: ${LANGUAGE_GUIDANCE[input.language]}`,
    `Style: ${STYLE_GUIDANCE[input.style]}`,
    "Write one natural draft following all grounding rules.",
  ].join("\n");
}
