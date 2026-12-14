import { composeInstantDraft } from "@/lib/reviews/instant-draft";
import type { DraftGenerationInput } from "./prompts";

export function generateFallbackDraft(input: DraftGenerationInput): string {
  const hasNote = Boolean(input.experienceNote?.trim());
  const hasHighlights = Boolean(input.highlightIds?.length);

  // Never fabricate filler text when the guest shared neither highlights nor note
  if (!hasNote && !hasHighlights) {
    return "";
  }

  return composeInstantDraft({
    restaurantName: input.restaurantName,
    dishNames: input.dishNames,
    language: input.language,
    highlightIds: input.highlightIds,
    experienceNote: input.experienceNote,
    variationSeed: Math.floor(Math.random() * 24),
  });
}
