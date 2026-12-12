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

function buildHighlightClause(
  highlightIds: ExperienceHighlightId[],
  language: ReviewLanguage,
): string | null {
  const uniqueIds = Array.from(new Set(highlightIds));
  const selected = uniqueIds
    .map((id) => HIGHLIGHT_BY_ID[id])
    .filter(Boolean);

  if (selected.length === 0) return null;

  const positives = selected
    .filter((item) => item.polarity === "positive")
    .map((item) => item.phrases[language]);
  const criticals = selected
    .filter((item) => item.polarity === "critical")
    .map((item) => item.phrases[language]);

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

function pickBySeed(variants: string[], seed: number): string {
  const idx = Math.abs(seed) % variants.length;
  return variants[idx] ?? variants[0]!;
}

/**
 * Generates an instant (0ms) grounded review draft strictly from the selected
 * dishes, customer-tapped honest highlights, and optional custom note.
 * Returns "" if neither dishes, highlights, nor custom note were provided.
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

  const highlightClause = buildHighlightClause(highlightIds, language);
  const note = cleanNoteSentence(experienceNote);
  const hasDishes = dishNames.length > 0;

  // Nothing provided at all -> don't invent generic filler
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
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    if (highlightClause) {
      return `${pickBySeed(
        [
          `${restaurantName} में ${highlightClause}।`,
          `आज ${restaurantName} विज़िट किया — ${highlightClause}।`,
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    return `${pickBySeed(
      [
        `${restaurantName} विज़िट किया। ${note}`,
        `${restaurantName}: ${note}`,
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
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    if (highlightClause) {
      return `${pickBySeed(
        [
          `${restaurantName} mein ${highlightClause}.`,
          `Aaj ${restaurantName} visit kiya — ${highlightClause}.`,
        ],
        variationSeed,
      )}${noteSuffix}`;
    }

    return `${pickBySeed(
      [
        `${restaurantName} visit kiya. ${note}`,
        `${restaurantName} ke baare mein: ${note}`,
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
      ],
      variationSeed,
    )}${noteSuffix}`;
  }

  if (highlightClause) {
    return `${pickBySeed(
      [
        `${capitalizeFirst(highlightClause)} at ${restaurantName}.`,
        `Visited ${restaurantName} — ${highlightClause}.`,
      ],
      variationSeed,
    )}${noteSuffix}`;
  }

  return `${pickBySeed(
    [
      `Visited ${restaurantName}. ${note}`,
      `At ${restaurantName}: ${note}`,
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
