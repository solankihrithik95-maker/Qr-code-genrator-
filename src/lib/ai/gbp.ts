import { GoogleGenAI } from "@google/genai";
import { isOwnerGbpGeminiEnabled } from "@/lib/env";
import type {
  GbpPostCta,
  GbpPostTopic,
  ReplyTone,
} from "@/lib/validators/gbp";
import { POST_CTA_LABELS } from "@/lib/validators/gbp";
import type { GenerationSource, ReviewLanguage } from "@/types/domain";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TIMEOUT_MS = 5000;

function cleanText(raw: string): string {
  return raw
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/\s+\n/g, "\n")
    .trim();
}

export interface OwnerReplyInput {
  restaurantName: string;
  areaHint?: string | null;
  dishNames: string[];
  customerReview: string;
  rating: number;
  tone: ReplyTone;
  language: ReviewLanguage;
}

export function generateFallbackOwnerReply(input: OwnerReplyInput): string {
  const { restaurantName, areaHint, dishNames, rating, tone, language } = input;
  const dishHint = dishNames[0];
  const shortArea = areaHint?.split("•")[0]?.trim();

  if (tone === "recovery" || rating <= 3) {
    if (language === "hindi") {
      return `${restaurantName} आने और ईमानदार फ़ीडबैक साझा करने के लिए धन्यवाद। हमें खेद है कि इस बार आपका अनुभव उम्मीद के मुताबिक नहीं रहा—हम आपकी बात को गंभीरता से ले रहे हैं और अगली बार बेहतर सेवा देने का प्रयास करेंगे।`;
    }
    if (language === "hinglish") {
      return `${restaurantName} visit karne aur apna honest feedback share karne ke liye thank you. Is baar jo kami rahi uske liye sorry—hum apni team ke sath is par zaroor kaam karenge. Next time aapko aur better experience dene ka poora effort karenge.`;
    }
    return `Thank you for visiting ${restaurantName} and sharing your honest feedback. We are sorry your experience did not fully meet expectations this time—we take this seriously with our team and hope to serve you much better on your next visit.`;
  }

  if (language === "hindi") {
    const contextLine =
      tone === "seo" && dishHint
        ? ` अगली बार ${dishHint} भी ज़रूर ट्राई करें।`
        : "";
    return `${restaurantName} आने और इतना अच्छा रिव्यू देने के लिए बहुत धन्यवाद!${contextLine} हम आपका दोबारा स्वागत करने के लिए उत्साहित हैं।`;
  }

  if (language === "hinglish") {
    const contextLine =
      tone === "seo" && dishHint
        ? ` Next time ${dishHint} bhi zaroor try kijiyega.`
        : "";
    return `${restaurantName} visit karne aur itne pyaare review ke liye dil se thank you!${contextLine} Aapka dobara welcome karne ka wait rahega.`;
  }

  if (tone === "seo") {
    const contextParts = [
      dishHint ? `our ${dishHint}` : null,
      shortArea ? `our spot (${shortArea})` : null,
    ].filter(Boolean);
    const context =
      contextParts.length > 0
        ? ` We are glad you enjoyed ${contextParts.join(" at ")}.`
        : "";
    return `Thank you so much for your kind review of ${restaurantName}!${context} Look forward to welcoming you again soon.`;
  }

  return `Thank you for taking the time to review ${restaurantName}! We truly appreciate your support and look forward to hosting you again soon.`;
}

export async function generateOwnerReviewReply(
  input: OwnerReplyInput,
): Promise<{ replyText: string; generationSource: GenerationSource }> {
  if (!isOwnerGbpGeminiEnabled()) {
    return {
      replyText: generateFallbackOwnerReply(input),
      generationSource: "fallback",
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      replyText: generateFallbackOwnerReply(input),
      generationSource: "fallback",
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const effectiveTone = input.rating <= 3 ? "recovery" : input.tone;

  const systemInstruction = [
    "You write short, polite, authentic Google Business Profile owner replies on behalf of a local restaurant.",
    "RULES:",
    "1. Address what the customer actually wrote without sounding robotic or copy-pasted.",
    "2. Never make unauthorized refund/discount promises on negative reviews; apologize calmly, show willingness to improve, and welcome them back.",
    "3. Keep it concise (2–3 crisp sentences, under 55 words), zero hashtags or emojis spam.",
    "4. Output ONLY the plain reply text ready to paste.",
  ].join("\n");

  const userPrompt = [
    `Business: ${input.restaurantName}`,
    input.areaHint ? `Location/Category context: ${input.areaHint}` : null,
    input.dishNames.length > 0
      ? `Popular menu items: ${input.dishNames.slice(0, 6).join(", ")}`
      : null,
    `Customer rating: ${input.rating} stars`,
    `Customer review: "${input.customerReview.trim()}"`,
    `Reply tone: ${
      effectiveTone === "recovery"
        ? "Calm, empathetic service recovery thanking them for honest feedback"
        : effectiveTone === "seo"
          ? "Warm appreciation that naturally includes the business name and dish/area context without stuffing"
          : "Warm, concise appreciation"
    }`,
    `Language: ${
      input.language === "hindi"
        ? "Natural everyday Hindi (Devanagari)"
        : input.language === "hinglish"
          ? "Natural everyday Hinglish (Romanized Hindi + English)"
          : "Natural everyday English"
    }`,
  ]
    .filter(Boolean)
    .join("\n");

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        abortSignal: controller.signal,
        systemInstruction,
        temperature: 0.65,
        maxOutputTokens: 220,
      },
    });

    const cleaned = cleanText(response.text ?? "");
    if (!cleaned) {
      return {
        replyText: generateFallbackOwnerReply(input),
        generationSource: "fallback",
      };
    }

    return { replyText: cleaned, generationSource: "gemini" };
  } catch {
    return {
      replyText: generateFallbackOwnerReply(input),
      generationSource: "fallback",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface GooglePostInput {
  restaurantName: string;
  areaHint?: string | null;
  dishNames: string[];
  topicType: GbpPostTopic;
  ctaType: GbpPostCta;
  featuredDish?: string;
  promoAngle?: string;
  language: ReviewLanguage;
}

export interface GeneratedGooglePost {
  headline: string;
  summary: string;
  photoIdea: string;
  ctaType: GbpPostCta;
  generationSource: GenerationSource;
}

export function generateFallbackGooglePost(
  input: GooglePostInput,
): Omit<GeneratedGooglePost, "generationSource"> {
  const dish = input.featuredDish?.trim() || input.dishNames[0] || "our fresh specials";
  const angle = input.promoAngle?.trim();
  const area = input.areaHint?.split("•")[0]?.trim() || "today";
  const ctaLabel = POST_CTA_LABELS[input.ctaType];

  if (input.language === "hindi") {
    const headline =
      input.topicType === "OFFER"
        ? `${restaurantShort(input.restaurantName)} स्पेशल: ${dish}`
        : `${restaurantShort(input.restaurantName)} — ${dish}`;
    const summary = angle
      ? `${input.restaurantName} में ${dish} का स्वाद लें। ${angle} आज ही डाइन-इन या टेकअवे के लिए पधारें (${ctaLabel})।`
      : `${input.restaurantName} (${area}) में गरमा-गरम ${dish} रोज़ ताज़ा बनाया जाता है। परिवार और दोस्तों के साथ ज़रूर विज़िट करें।`;
    return {
      headline: headline.slice(0, 58),
      summary,
      photoIdea: `Upload a bright, real close-up photo of ${dish} with zero heavy text overlays.`,
      ctaType: input.ctaType,
    };
  }

  if (input.language === "hinglish") {
    const headline =
      input.topicType === "OFFER"
        ? `Special at ${restaurantShort(input.restaurantName)}: ${dish}`
        : `Fresh Today at ${restaurantShort(input.restaurantName)}`;
    const summary = angle
      ? `${input.restaurantName} mein fresh ${dish} try kijiye! ${angle}. Dine-in aur takeaway dono ke liye open hain — tap "${ctaLabel}".`
      : `${input.restaurantName} (${area}) par garma-garam ${dish} freshly prepared milta hai. Aaj evening snacks ya dinner ke liye zaroor visit karein!`;
    return {
      headline: headline.slice(0, 58),
      summary,
      photoIdea: `Pair with a bright, natural photo of ${dish} plated fresh at the counter/table.`,
      ctaType: input.ctaType,
    };
  }

  const headline =
    input.topicType === "OFFER"
      ? `Special on ${dish} at ${restaurantShort(input.restaurantName)}`
      : input.topicType === "EVENT"
        ? `Weekend Spotlight: ${dish}`
        : `Freshly Prepared ${dish}`;
  const summary = angle
    ? `Stop by ${input.restaurantName} (${area}) for ${dish}. ${angle}. Available for dine-in and takeaway — tap ${ctaLabel} to reach us.`
    : `Craving ${dish}? Visit ${restaurantName(input.restaurantName)} (${area}) for freshly prepared favourites made to order for dine-in and takeaway.`;

  return {
    headline: headline.slice(0, 58),
    summary,
    photoIdea: `Real bright food photo of ${dish} without promotional borders (performs best on Google Maps).`,
    ctaType: input.ctaType,
  };
}

function restaurantShort(name: string): string {
  return name.trim().slice(0, 28);
}

function restaurantName(name: string): string {
  return name.trim();
}

export async function generateGoogleBusinessPost(
  input: GooglePostInput,
): Promise<GeneratedGooglePost> {
  const fallback = generateFallbackGooglePost(input);

  if (!isOwnerGbpGeminiEnabled()) {
    return {
      ...fallback,
      generationSource: "fallback",
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ...fallback,
      generationSource: "fallback",
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  const systemInstruction = [
    "You write clean Google Business Profile update drafts for restaurants and local shops.",
    "STRICT OUTPUT FORMAT: Return valid JSON only with keys: headline (max 55 chars), summary (2–3 crisp sentences, 35–65 words, zero hashtags or ALL-CAPS), photoIdea (1 short sentence).",
    "Do not invent discounts or prices not mentioned in the input.",
  ].join("\n");

  const userPrompt = [
    `Business: ${input.restaurantName}`,
    input.areaHint ? `Location/Description: ${input.areaHint}` : null,
    `Post Type: ${input.topicType}`,
    `CTA Button: ${POST_CTA_LABELS[input.ctaType]}`,
    `Featured item/dish: ${input.featuredDish?.trim() || input.dishNames[0] || "Menu highlights"}`,
    input.promoAngle?.trim()
      ? `Specific angle/details: ${input.promoAngle.trim()}`
      : null,
    `Language: ${
      input.language === "hindi"
        ? "Natural Hindi (Devanagari)"
        : input.language === "hinglish"
          ? "Natural Hinglish"
          : "Natural everyday English"
    }`,
  ]
    .filter(Boolean)
    .join("\n");

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        abortSignal: controller.signal,
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.7,
        maxOutputTokens: 320,
      },
    });

    const parsed = JSON.parse(response.text ?? "{}") as Partial<{
      headline: string;
      summary: string;
      photoIdea: string;
    }>;

    if (!parsed.summary || !parsed.headline) {
      return { ...fallback, generationSource: "fallback" };
    }

    return {
      headline: cleanText(parsed.headline).slice(0, 58),
      summary: cleanText(parsed.summary),
      photoIdea: cleanText(parsed.photoIdea || fallback.photoIdea),
      ctaType: input.ctaType,
      generationSource: "gemini",
    };
  } catch {
    return { ...fallback, generationSource: "fallback" };
  } finally {
    clearTimeout(timeoutId);
  }
}
