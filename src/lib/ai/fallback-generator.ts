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

export function generateFallbackDraft(input: DraftGenerationInput): string {
  const { restaurantName, dishNames, language, style, experienceNote } = input;
  const note = cleanNote(experienceNote);
  const dishesEn = formatDishList(dishNames, "and");
  const dishesHi = formatDishList(dishNames, "और");
  const dishesHinglish = formatDishList(dishNames, "aur");

  if (language === "hindi") {
    if (dishNames.length > 0 && note) {
      if (style === "short") {
        return `${restaurantName} में ${dishesHi} ऑर्डर किया। ${note}`;
      }
      if (style === "detailed") {
        return `आज ${restaurantName} आना हुआ और यहाँ से ${dishesHi} ऑर्डर किया। अपने अनुभव के बारे में: ${note} यह मेरा वास्तविक अनुभव है।`;
      }
      return `आज ${restaurantName} में ${dishesHi} ऑर्डर किया। ${note}`;
    }

    if (dishNames.length > 0) {
      if (style === "short") {
        return `आज ${restaurantName} में ${dishesHi} ऑर्डर किया।`;
      }
      if (style === "detailed") {
        return `आज ${restaurantName} विज़िट किया और ${dishesHi} ऑर्डर किया। यहाँ से जुड़ी अपनी बात और अनुभव साझा कर रहा हूँ।`;
      }
      return `आज ${restaurantName} विज़िट किया और ${dishesHi} ऑर्डर किया।`;
    }

    if (note) {
      return style === "detailed"
        ? `आज ${restaurantName} विज़िट किया। अपने अनुभव के बारे में: ${note}`
        : `${restaurantName} विज़िट किया। ${note}`;
    }

    return style === "short"
      ? `आज ${restaurantName} विज़िट किया।`
      : `आज ${restaurantName} आना हुआ और अपना अनुभव यहाँ साझा कर रहा हूँ।`;
  }

  if (language === "hinglish") {
    if (dishNames.length > 0 && note) {
      if (style === "short") {
        return `${restaurantName} mein ${dishesHinglish} try kiya. ${note}`;
      }
      if (style === "detailed") {
        return `Aaj ${restaurantName} visit kiya aur ${dishesHinglish} order kiya. Mere visit ke baare mein: ${note}`;
      }
      return `Aaj ${restaurantName} mein ${dishesHinglish} order kiya. ${note}`;
    }

    if (dishNames.length > 0) {
      if (style === "short") {
        return `Aaj ${restaurantName} mein ${dishesHinglish} try kiya.`;
      }
      if (style === "detailed") {
        return `Aaj ${restaurantName} visit kiya aur ${dishesHinglish} order kiya. Apne visit ka honest experience yahan share kar raha hoon.`;
      }
      return `Aaj ${restaurantName} visit kiya aur ${dishesHinglish} order kiya.`;
    }

    if (note) {
      return style === "detailed"
        ? `Aaj ${restaurantName} visit kiya. Mere experience ke baare mein: ${note}`
        : `${restaurantName} visit kiya. ${note}`;
    }

    return style === "short"
      ? `Aaj ${restaurantName} visit kiya.`
      : `Aaj ${restaurantName} visit kiya aur apna honest experience share kar raha hoon.`;
  }

  // English (default)
  if (dishNames.length > 0 && note) {
    if (style === "short") {
      return `Ordered ${dishesEn} at ${restaurantName}. ${note}`;
    }
    if (style === "detailed") {
      return `Stopped by ${restaurantName} and had ${dishesEn}. Here is my note from the visit: ${note}`;
    }
    return `Visited ${restaurantName} and ordered ${dishesEn}. ${note}`;
  }

  if (dishNames.length > 0) {
    if (style === "short") {
      return `Visited ${restaurantName} and ordered ${dishesEn}.`;
    }
    if (style === "detailed") {
      return `Stopped by ${restaurantName} today and ordered ${dishesEn}. Sharing my visit details for anyone checking out the menu.`;
    }
    return `Visited ${restaurantName} today and ordered ${dishesEn}.`;
  }

  if (note) {
    return style === "detailed"
      ? `Visited ${restaurantName} today. Notes from my visit: ${note}`
      : `Visited ${restaurantName}. ${note}`;
  }

  return style === "short"
    ? `Visited ${restaurantName} today.`
    : `Visited ${restaurantName} today and wanted to share my experience.`;
}
