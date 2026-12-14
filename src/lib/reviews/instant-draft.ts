import type { ReviewLanguage } from "@/types/domain";
import {
  HIGHLIGHT_BY_ID,
  type ExperienceHighlightId,
} from "./highlights";

export interface InstantDraftInput {
  restaurantName: string;
  dishNames: string[];
  language: ReviewLanguage;
  highlightIds?: ExperienceHighlightId[];
  experienceNote?: string;
  variationSeed?: number;
}

export function formatDishList(dishes: string[], conjunction: string): string {
  if (dishes.length === 0) return "";
  if (dishes.length === 1) return dishes[0];
  if (dishes.length === 2) return `${dishes[0]} ${conjunction} ${dishes[1]}`;
  return `${dishes.slice(0, -1).join(", ")} ${conjunction} ${dishes[dishes.length - 1]}`;
}

function capitalizeFirst(text: string): string {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function cleanNoteSentence(note?: string): string | null {
  if (!note) return null;
  const trimmed = note.trim().replace(/\s+/g, " ");
  if (!trimmed) return null;
  const capped = capitalizeFirst(trimmed);
  return capped.endsWith(".") || capped.endsWith("!") || capped.endsWith("।")
    ? capped
    : `${capped}.`;
}

function joinClauseList(items: string[], conjunction: string): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} ${conjunction} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} ${conjunction} ${items[items.length - 1]}`;
}

function pickBySeed<T>(variants: readonly T[], seed: number): T {
  const idx = Math.abs(seed) % variants.length;
  return variants[idx] ?? variants[0]!;
}

function buildHighlightClause(
  highlightIds: ExperienceHighlightId[],
  language: ReviewLanguage,
  phraseSeed: number,
): string | null {
  const uniqueIds = Array.from(new Set(highlightIds));
  const selected = uniqueIds
    .map((id) => HIGHLIGHT_BY_ID[id])
    .filter(Boolean);

  if (selected.length === 0) return null;

  const positives = selected
    .filter((item) => item.polarity === "positive")
    .map((item, idx) => pickBySeed(item.phrases[language], phraseSeed + idx));
  const criticals = selected
    .filter((item) => item.polarity === "critical")
    .map((item, idx) =>
      pickBySeed(item.phrases[language], phraseSeed + idx + 1),
    );

  const andWord =
    language === "hindi" ? "और" : language === "hinglish" ? "aur" : "and";
  const butWord =
    language === "hindi"
      ? "लेकिन"
      : language === "hinglish"
        ? "lekin"
        : "though";

  const posText = joinClauseList(positives, andWord);
  const critText = joinClauseList(criticals, andWord);

  if (posText && critText) {
    return `${posText}, ${butWord} ${critText}`;
  }
  return posText || critText || null;
}

/**
 * Generates an instant (0ms) grounded review draft strictly from the selected
 * dishes, customer-tapped honest highlights, and optional custom note.
 * Combines 8+ sentence structures x 3 phrasing variants per highlight for
 * natural non-repetitive drafts without inventing opinions or filler.
 */
export function composeInstantDraft(input: InstantDraftInput): string {
  const {
    restaurantName,
    dishNames,
    language,
    highlightIds = [],
    experienceNote,
    variationSeed = 0,
  } = input;

  // Offset phrase index independently from sentence structure index
  const phraseSeed = Math.floor(Math.abs(variationSeed) / 3);
  const highlightClause = buildHighlightClause(
    highlightIds,
    language,
    phraseSeed,
  );
  const note = cleanNoteSentence(experienceNote);
  const hasDishes = dishNames.length > 0;

  if (!hasDishes && !highlightClause && !note) {
    return "";
  }

  const dishesEn = formatDishList(dishNames, "and");
  const dishesHi = formatDishList(dishNames, "और");
  const dishesHinglish = formatDishList(dishNames, "aur");
  const noteSuffix = note ? ` ${note}` : "";

  if (language === "hindi") {
    if (hasDishes && highlightClause) {
      return `${pickBySeed(
        [
          `${restaurantName} में ${dishesHi} ऑर्डर किया — ${highlightClause}।`,
          `आज ${restaurantName} से ${dishesHi} लिया, ${highlightClause}।`,
          `${dishesHi} (${restaurantName}) ट्राई किया और ${highlightClause}।`,
          `${restaurantName} विज़िट करके ${dishesHi} खाया। ${capitalizeFirst(highlightClause)}।`,
          `यहाँ ${restaurantName} में ${dishesHi} लिया — ${highlightClause}।`,
          `${dishesHi} के लिए ${restaurantName} गया था; ${highlightClause}।`,
          `आज का ऑर्डर ${restaurantName} से ${dishesHi} रहा, जहाँ ${highlightClause}।`,
          `${restaurantName} पर ${dishesHi} ट्राई किया — ${highlightClause}।`,
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    if (hasDishes) {
      return `${pickBySeed(
        [
          `${restaurantName} में ${dishesHi} ऑर्डर किया।`,
          `आज ${restaurantName} से ${dishesHi} ट्राई किया।`,
          `${dishesHi} (${restaurantName}) लिया।`,
          `${restaurantName} विज़िट किया और ${dishesHi} खाया।`,
          `आज ${restaurantName} पर ${dishesHi} ऑर्डर किया था।`,
          `यहाँ ${restaurantName} से ${dishesHi} ट्राई किया।`,
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    if (highlightClause) {
      return `${pickBySeed(
        [
          `${restaurantName} में ${highlightClause}।`,
          `आज ${restaurantName} विज़िट किया — ${highlightClause}।`,
          `${restaurantName} गया था, और ${highlightClause}।`,
          `${capitalizeFirst(highlightClause)} (${restaurantName})।`,
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    return `${pickBySeed(
      [
        `${restaurantName} विज़िट किया। ${note}`,
        `${restaurantName}: ${note}`,
        `आज ${restaurantName} गया था। ${note}`,
      ],
      variationSeed,
    )}`;
  }

  if (language === "hinglish") {
    if (hasDishes && highlightClause) {
      return `${pickBySeed(
        [
          `${restaurantName} mein ${dishesHinglish} try kiya — ${highlightClause}.`,
          `Aaj ${restaurantName} se ${dishesHinglish} order kiya, ${highlightClause}.`,
          `${dishesHinglish} at ${restaurantName} — ${highlightClause}.`,
          `${restaurantName} gaya tha aur ${dishesHinglish} liya. ${capitalizeFirst(highlightClause)}.`,
          `Yahan ${restaurantName} par ${dishesHinglish} khaya — ${highlightClause}.`,
          `${restaurantName} se ${dishesHinglish} order kiya tha; ${highlightClause}.`,
          `Aaj ${dishesHinglish} try kiya ${restaurantName} mein, aur ${highlightClause}.`,
          `Stopped by ${restaurantName} for ${dishesHinglish} — ${highlightClause}.`,
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    if (hasDishes) {
      return `${pickBySeed(
        [
          `${restaurantName} mein ${dishesHinglish} order kiya.`,
          `Aaj ${restaurantName} se ${dishesHinglish} try kiya.`,
          `${dishesHinglish} at ${restaurantName}.`,
          `${restaurantName} par ${dishesHinglish} liya aaj.`,
          `Yahan ${restaurantName} mein ${dishesHinglish} khaya.`,
          `Ordered ${dishesHinglish} from ${restaurantName}.`,
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    if (highlightClause) {
      return `${pickBySeed(
        [
          `${restaurantName} mein ${highlightClause}.`,
          `Aaj ${restaurantName} visit kiya — ${highlightClause}.`,
          `${restaurantName} gaya tha aur ${highlightClause}.`,
          `${capitalizeFirst(highlightClause)} at ${restaurantName}.`,
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    return `${pickBySeed(
      [
        `${restaurantName} visit kiya. ${note}`,
        `${restaurantName} ke baare mein: ${note}`,
        `Aaj ${restaurantName} gaya tha. ${note}`,
      ],
      variationSeed,
    )}`;
  }

  // English
  if (hasDishes && highlightClause) {
    return `${pickBySeed(
      [
        `Ordered ${dishesEn} at ${restaurantName} — ${highlightClause}.`,
        `Stopped by ${restaurantName} for ${dishesEn}, and ${highlightClause}.`,
        `Tried ${dishesEn} from ${restaurantName} — ${highlightClause}.`,
        `Had ${dishesEn} at ${restaurantName}. ${capitalizeFirst(highlightClause)}.`,
        `Picked up ${dishesEn} at ${restaurantName}, where ${highlightClause}.`,
        `Went to ${restaurantName} for ${dishesEn} and noticed ${highlightClause}.`,
        `My order of ${dishesEn} at ${restaurantName}: ${highlightClause}.`,
        `Visited ${restaurantName} today for ${dishesEn} — ${highlightClause}.`,
      ],
      variationSeed,
    )}${noteSuffix}`;
  }

  if (hasDishes) {
    return `${pickBySeed(
      [
        `Ordered ${dishesEn} at ${restaurantName}.`,
        `Tried ${dishesEn} at ${restaurantName}.`,
        `Had ${dishesEn} from ${restaurantName}.`,
        `Stopped by ${restaurantName} for ${dishesEn}.`,
        `Picked up ${dishesEn} at ${restaurantName} today.`,
        `Grabbed ${dishesEn} from ${restaurantName}.`,
      ],
      variationSeed,
    )}${noteSuffix}`;
  }

  if (highlightClause) {
    return `${pickBySeed(
      [
        `${capitalizeFirst(highlightClause)} at ${restaurantName}.`,
        `Visited ${restaurantName} — ${highlightClause}.`,
        `Stopped by ${restaurantName} today, and ${highlightClause}.`,
        `At ${restaurantName}, ${highlightClause}.`,
      ],
      variationSeed,
    )}${noteSuffix}`;
  }

  return `${pickBySeed(
    [
      `Visited ${restaurantName}. ${note}`,
      `At ${restaurantName}: ${note}`,
      `Stopped by ${restaurantName} today. ${note}`,
    ],
    variationSeed,
  )}`;
}

export function describeHighlightsForPrompt(
  highlightIds: ExperienceHighlightId[],
): string[] {
  return Array.from(new Set(highlightIds))
    .map((id) => HIGHLIGHT_BY_ID[id]?.label)
    .filter((label): label is string => Boolean(label));
}
