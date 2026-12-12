import type { DraftGenerationInput } from "./prompts";

function formatDishList(dishes: string[], conjunction: string): string {
  if (dishes.length === 0) return "";
  if (dishes.length === 1) return dishes[0];
  if (dishes.length === 2) return `${dishes[0]} ${conjunction} ${dishes[1]}`;
  return `${dishes.slice(0, -1).join(", ")} ${conjunction} ${dishes[dishes.length - 1]}`;
}

function cleanNote(note?: string): string | null {
  if (!note) return null;
  const trimmed = note.trim().replace(/\s+/g, " ");
  if (!trimmed) return null;
  return trimmed.endsWith(".") || trimmed.endsWith("!") || trimmed.endsWith("।")
    ? trimmed
    : `${trimmed}.`;
}

function pickVariant(variants: string[]): string {
  const idx = Math.floor(Math.random() * variants.length);
  return variants[idx] ?? variants[0]!;
}

export function generateFallbackDraft(input: DraftGenerationInput): string {
  const { restaurantName, dishNames, language, experienceNote } = input;
  const note = cleanNote(experienceNote);

  // Never generate filler text when the guest has not shared an actual note
  if (!note) {
    return "";
  }

  const dishesEn = formatDishList(dishNames, "and");
  const dishesHi = formatDishList(dishNames, "और");
  const dishesHinglish = formatDishList(dishNames, "aur");

  if (language === "hindi") {
    if (dishNames.length > 0) {
      return pickVariant([
        `${restaurantName} में ${dishesHi} ऑर्डर किया। ${note}`,
        `${dishesHi} (${restaurantName}) — ${note}`,
        `आज ${restaurantName} से ${dishesHi} लिया। ${note}`,
      ]);
    }
    return pickVariant([
      `${restaurantName} विज़िट किया। ${note}`,
      `${restaurantName} में अनुभव: ${note}`,
    ]);
  }

  if (language === "hinglish") {
    if (dishNames.length > 0) {
      return pickVariant([
        `${restaurantName} mein ${dishesHinglish} order kiya. ${note}`,
        `Aaj ${restaurantName} se ${dishesHinglish} try kiya. ${note}`,
        `${dishesHinglish} at ${restaurantName} — ${note}`,
      ]);
    }
    return pickVariant([
      `${restaurantName} visit kiya. ${note}`,
      `${restaurantName} ke baare mein: ${note}`,
    ]);
  }

  // English (default short grounded draft)
  if (dishNames.length > 0) {
    return pickVariant([
      `Ordered ${dishesEn} at ${restaurantName}. ${note}`,
      `Tried ${dishesEn} at ${restaurantName}. ${note}`,
      `Had ${dishesEn} from ${restaurantName} — ${note}`,
    ]);
  }

  return pickVariant([
    `Visited ${restaurantName}. ${note}`,
    `At ${restaurantName}: ${note}`,
  ]);
}
