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
  phrases: Record<ReviewLanguage, readonly string[]>;
}

export const EXPERIENCE_HIGHLIGHTS: readonly ExperienceHighlightOption[] = [
  {
    id: "good_taste",
    label: "Tasty food",
    polarity: "positive",
    phrases: {
      english: [
        "the food tasted good",
        "enjoyed the taste of the food",
        "flavours were really nice",
      ],
      hindi: [
        "खाना स्वादिष्ट था",
        "खाने का स्वाद बहुत अच्छा लगा",
        "स्वाद बढ़िया था",
      ],
      hinglish: [
        "khana kaafi tasty tha",
        "taste bahut accha laga",
        "food ka taste badhiya tha",
      ],
    },
  },
  {
    id: "fresh_hot",
    label: "Fresh & hot",
    polarity: "positive",
    phrases: {
      english: [
        "everything was served fresh and hot",
        "food arrived hot and crisp",
        "served nice and fresh",
      ],
      hindi: [
        "सब कुछ ताज़ा और गरमा-गरम सर्व हुआ",
        "खाना बिल्कुल ताज़ा और गरम मिला",
        "फ्रेश और क्रिस्पी सर्व किया गया",
      ],
      hinglish: [
        "sab fresh aur garam serve hua",
        "garam aur crispy serve hua",
        "food bilkul fresh mila",
      ],
    },
  },
  {
    id: "quick_service",
    label: "Fast service",
    polarity: "positive",
    phrases: {
      english: [
        "service was quick",
        "order came out fast",
        "did not have to wait long",
      ],
      hindi: [
        "सर्विस तेज़ थी",
        "ऑर्डर जल्दी मिल गया",
        "ज़्यादा इंतज़ार नहीं करना पड़ा",
      ],
      hinglish: [
        "service kaafi fast thi",
        "order jaldi aa gaya",
        "zyada wait nahi karna pada",
      ],
    },
  },
  {
    id: "friendly_staff",
    label: "Friendly staff",
    polarity: "positive",
    phrases: {
      english: [
        "staff was polite and helpful",
        "friendly team at the counter",
        "people here were welcoming",
      ],
      hindi: [
        "स्टाफ का व्यवहार अच्छा था",
        "स्टाफ काफी विनम्र और मददगार था",
        "काउंटर पर स्टाफ मिलनसार था",
      ],
      hinglish: [
        "staff kaafi polite aur helpful tha",
        "staff ka nature friendly laga",
        "team kaafi welcoming thi",
      ],
    },
  },
  {
    id: "value_for_money",
    label: "Value for money",
    polarity: "positive",
    phrases: {
      english: [
        "good value for money",
        "fair pricing for the portion",
        "worth the price",
      ],
      hindi: [
        "कीमत के हिसाब से अच्छी वैल्यू लगी",
        "दाम और मात्रा दोनों सही लगे",
        "पैसे वसूल लगा",
      ],
      hinglish: [
        "price ke hisaab se value for money laga",
        "portion aur rate dono sahi lage",
        "budget-friendly aur worth it laga",
      ],
    },
  },
  {
    id: "nice_vibe",
    label: "Good vibe",
    polarity: "positive",
    phrases: {
      english: [
        "nice place to sit and hang out",
        "comfortable seating and vibe",
        "pleasant spot to eat",
      ],
      hindi: [
        "बैठने के लिए अच्छी जगह है",
        "माहौल साफ और आरामदायक लगा",
        "खाने के लिए बढ़िया माहौल है",
      ],
      hinglish: [
        "baithne ke liye acchi jagah hai",
        "sitting aur vibe kaafi chill laga",
        "clean aur cozy spot hai",
      ],
    },
  },
  {
    id: "wait_a_bit_long",
    label: "Wait was a bit long",
    polarity: "critical",
    phrases: {
      english: [
        "waiting time felt a bit long",
        "service took slightly longer than expected",
        "order took a little extra time",
      ],
      hindi: [
        "थोड़ा इंतज़ार ज़्यादा लगा",
        "ऑर्डर आने में थोड़ा ज़्यादा समय लगा",
        "सर्विस थोड़ी तेज़ हो सकती थी",
      ],
      hinglish: [
        "thoda wait time zyada laga",
        "order aane mein thoda extra time laga",
        "service thodi fast ho sakti thi",
      ],
    },
  },
  {
    id: "taste_could_improve",
    label: "Taste could improve",
    polarity: "critical",
    phrases: {
      english: [
        "taste could be a bit better",
        "seasoning felt slightly off for me",
        "flavour could use a small touch-up",
      ],
      hindi: [
        "स्वाद थोड़ा और बेहतर हो सकता था",
        "फ्लेवर उम्मीद से थोड़ा हल्का लगा",
        "स्वाद में थोड़ा सुधार हो सकता है",
      ],
      hinglish: [
        "taste thoda aur better ho sakta tha",
        "flavour thoda aur balanced ho sakta tha",
        "taste expectations se thoda kam laga",
      ],
    },
  },
] as const;

export const HIGHLIGHT_BY_ID: Record<
  ExperienceHighlightId,
  ExperienceHighlightOption
> = Object.fromEntries(
  EXPERIENCE_HIGHLIGHTS.map((opt) => [opt.id, opt]),
) as Record<ExperienceHighlightId, ExperienceHighlightOption>;
