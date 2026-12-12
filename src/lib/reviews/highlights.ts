import type { ReviewLanguage } from "@/types/domain";

export const HIGHLIGHT_IDS = [
  "good_taste",
  "fresh_hot",
  "quick_service",
  "friendly_staff",
  "value_for_money",
  "nice_vibe",
  "wait_a_bit_long",
  "taste_could_improve",
] as const;

export type ExperienceHighlightId = (typeof HIGHLIGHT_IDS)[number];

export interface ExperienceHighlightOption {
  id: ExperienceHighlightId;
  label: string;
  polarity: "positive" | "critical";
  phrases: Record<ReviewLanguage, string>;
}

export const EXPERIENCE_HIGHLIGHTS: readonly ExperienceHighlightOption[] = [
  {
    id: "good_taste",
    label: "Tasty food",
    polarity: "positive",
    phrases: {
      english: "the food tasted good",
      hindi: "खाना स्वादिष्ट था",
      hinglish: "khana kaafi tasty tha",
    },
  },
  {
    id: "fresh_hot",
    label: "Fresh & hot",
    polarity: "positive",
    phrases: {
      english: "everything was served fresh and hot",
      hindi: "सब कुछ ताज़ा और गरमा-गरम सर्व हुआ",
      hinglish: "sab fresh aur garam serve hua",
    },
  },
  {
    id: "quick_service",
    label: "Fast service",
    polarity: "positive",
    phrases: {
      english: "service was quick",
      hindi: "सर्विस तेज़ थी",
      hinglish: "service kaafi fast thi",
    },
  },
  {
    id: "friendly_staff",
    label: "Friendly staff",
    polarity: "positive",
    phrases: {
      english: "staff was polite and helpful",
      hindi: "स्टाफ का व्यवहार अच्छा था",
      hinglish: "staff kaafi polite aur helpful tha",
    },
  },
  {
    id: "value_for_money",
    label: "Value for money",
    polarity: "positive",
    phrases: {
      english: "good value for money",
      hindi: "कीमत के हिसाब से अच्छी वैल्यू लगी",
      hinglish: "price ke hisaab se value for money laga",
    },
  },
  {
    id: "nice_vibe",
    label: "Good vibe",
    polarity: "positive",
    phrases: {
      english: "nice place to sit and hang out",
      hindi: "बैठने के लिए अच्छी जगह है",
      hinglish: "baithne ke liye acchi jagah hai",
    },
  },
  {
    id: "wait_a_bit_long",
    label: "Wait was a bit long",
    polarity: "critical",
    phrases: {
      english: "waiting time felt a bit long",
      hindi: "थोड़ा इंतज़ार ज़्यादा लगा",
      hinglish: "thoda wait time zyada laga",
    },
  },
  {
    id: "taste_could_improve",
    label: "Taste could improve",
    polarity: "critical",
    phrases: {
      english: "taste could be a bit better",
      hindi: "स्वाद थोड़ा और बेहतर हो सकता था",
      hinglish: "taste thoda aur better ho sakta tha",
    },
  },
] as const;

export const HIGHLIGHT_BY_ID: Record<
  ExperienceHighlightId,
  ExperienceHighlightOption
> = Object.fromEntries(
  EXPERIENCE_HIGHLIGHTS.map((opt) => [opt.id, opt]),
) as Record<ExperienceHighlightId, ExperienceHighlightOption>;
