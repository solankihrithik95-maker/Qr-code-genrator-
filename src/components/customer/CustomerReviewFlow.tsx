"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  LANGUAGE_LABELS,
  REVIEW_LANGUAGES,
  REVIEW_STYLES,
  STYLE_LABELS,
  type GenerationSource,
  type PublicRestaurantData,
  type ReviewLanguage,
  type ReviewStyle,
} from "@/types/domain";
import { cn } from "@/lib/utils/cn";
import { Badge, Button, Card, CardContent, StatusBanner } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";
import { DishSelector } from "./DishSelector";

const NEUTRAL_CONTEXT_CHIPS = [
  "Dine-in visit",
  "Takeaway order",
  "With family",
  "Quick meal",
] as const;

export function CustomerReviewFlow({ data }: { data: PublicRestaurantData }) {
  const { restaurant, categories, items } = data;

  const [step, setStep] = useState<"select" | "review">("select");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [language, setLanguage] = useState<ReviewLanguage>(
    restaurant.default_language,
  );
  const [style, setStyle] = useState<ReviewStyle>("natural");
  const [experienceNote, setExperienceNote] = useState("");

  const [generating, setGenerating] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [generationSource, setGenerationSource] =
    useState<GenerationSource | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedItems = useMemo(() => {
    const idSet = new Set(selectedIds);
    return items.filter((item) => idSet.has(item.id));
  }, [items, selectedIds]);

  function toggleItem(itemId: string) {
    setSelectedIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : prev.length < 15
          ? [...prev, itemId]
          : prev,
    );
  }

  function appendContextChip(chip: string) {
    setExperienceNote((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      const next = `${trimmed}, ${chip}`;
      return next.length <= 240 ? next : prev;
    });
  }

  async function handleGenerateDraft() {
    setErrorMessage(null);
    setGenerating(true);

    try {
      const response = await fetch("/api/reviews/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug: restaurant.slug,
          selectedItemIds: selectedIds,
          language,
          style,
          experienceNote,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        draftText?: string;
        generationSource?: GenerationSource;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.draftText) {
        setErrorMessage(
          payload.error ?? "Unable to generate a draft right now. Please try again.",
        );
        return;
      }

      setDraftText(payload.draftText);
      setGenerationSource(payload.generationSource ?? "fallback");
    } catch {
      setErrorMessage("Network error while generating draft. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  const initials = restaurant.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Restaurant Brand Header */}
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-2xl items-center gap-3.5 px-4 py-4">
          {restaurant.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={restaurant.logo_url}
              alt={`${restaurant.name} logo`}
              className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-border-subtle bg-canvas"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-base font-bold text-white shadow-xs">
              {initials || "QR"}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold tracking-tight text-ink">
              {restaurant.name}
            </h1>
            {restaurant.description ? (
              <p className="line-clamp-2 text-xs sm:text-sm text-ink-muted">
                {restaurant.description}
              </p>
            ) : (
              <p className="text-xs text-ink-muted">
                Tap what you ordered to share a quick Google review
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 pb-28">
        {step === "select" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">
                  What did you order today?
                </p>
                <p className="text-xs text-ink-muted">
                  Tap one or more dishes—or skip to write freely.
                </p>
              </div>
              {selectedItems.length > 0 && (
                <Badge variant="brand">
                  {selectedItems.length} selected
                </Badge>
              )}
            </div>

            {selectedItems.length > 0 && (
              <div className="flex flex-wrap gap-1.5 rounded-2xl border border-brand/20 bg-surface p-3">
                {selectedItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand cursor-pointer"
                  >
                    <span>{item.name}</span>
                    <X className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            )}

            <DishSelector
              categories={categories}
              items={items}
              selectedIds={selectedIds}
              onToggleItem={toggleItem}
            />
          </div>
        ) : (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => setStep("select")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Change selected dishes
            </button>

            {errorMessage && (
              <StatusBanner tone="error">{errorMessage}</StatusBanner>
            )}

            <Card>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Selected Items
                  </p>
                  {selectedItems.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedItems.map((item) => (
                        <Badge key={item.id} variant="brand">
                          {item.name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-ink-muted">
                      No specific dishes selected — general visit draft.
                    </p>
                  )}
                </div>

                {/* Language Selector */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Language
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {REVIEW_LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguage(lang)}
                        className={cn(
                          "min-h-11 rounded-xl border px-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                          language === lang
                            ? "border-brand bg-brand text-white"
                            : "border-border-strong bg-surface text-ink hover:bg-surface-muted",
                        )}
                      >
                        {LANGUAGE_LABELS[lang]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Style Selector */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Writing Style
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {REVIEW_STYLES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStyle(s)}
                        className={cn(
                          "min-h-12 rounded-xl border px-2.5 py-2 text-center transition-colors cursor-pointer",
                          style === s
                            ? "border-ink bg-ink text-white"
                            : "border-border-strong bg-surface text-ink hover:bg-surface-muted",
                        )}
                      >
                        <p className="text-xs sm:text-sm font-semibold">
                          {STYLE_LABELS[s].label}
                        </p>
                        <p
                          className={cn(
                            "text-[10px] leading-tight",
                            style === s ? "text-white/80" : "text-ink-subtle",
                          )}
                        >
                          {STYLE_LABELS[s].hint}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Honest Context */}
                <div className="space-y-2">
                  <label
                    htmlFor="customer_experience_note"
                    className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
                  >
                    Add Your Own Experience (Optional)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {NEUTRAL_CONTEXT_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => appendContextChip(chip)}
                        className="rounded-full border border-border-strong bg-canvas px-3 py-1 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="customer_experience_note"
                    rows={2}
                    maxLength={240}
                    value={experienceNote}
                    onChange={(e) => setExperienceNote(e.target.value)}
                    placeholder="e.g., Crispy dosa, quick service, or anything honest you'd like mentioned..."
                    className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                  />
                </div>

                {/* 1-Tap Generate Button */}
                <Button
                  type="button"
                  size="lg"
                  fullWidth
                  loading={generating}
                  onClick={handleGenerateDraft}
                >
                  <Sparkles className="h-4 w-4" />
                  {draftText ? "Regenerate Review Draft" : "Generate Review Draft"}
                </Button>
              </CardContent>
            </Card>

            {/* Editable Draft Result Card */}
            {draftText && (
              <Card className="border-brand/30">
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">
                      Your Review Draft (Editable)
                    </p>
                    <div className="flex items-center gap-2">
                      {generationSource && (
                        <Badge
                          variant={
                            generationSource === "gemini" ? "brand" : "neutral"
                          }
                        >
                          {generationSource === "gemini"
                            ? "Gemini Draft"
                            : "Quick Template"}
                        </Badge>
                      )}
                      <button
                        type="button"
                        disabled={generating}
                        onClick={handleGenerateDraft}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    aria-label="Editable review draft"
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-3 text-sm leading-relaxed text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  />

                  <a
                    href={restaurant.google_review_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses({
                      variant: "primary",
                      size: "lg",
                      fullWidth: true,
                    })}
                  >
                    Open Google Reviews
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </CardContent>
              </Card>
            )}

            {/* Equal Access Policy Footer */}
            <div className="flex items-start gap-2.5 rounded-2xl bg-surface p-4 text-xs text-ink-muted border border-border-subtle">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div className="space-y-2 flex-1">
                <p>
                  Every customer receives equal access to Google Reviews. Edit
                  the draft freely so it reflects your genuine experience.
                </p>
                {!draftText && (
                  <a
                    href={restaurant.google_review_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                  >
                    Or open Google Reviews directly
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom Action Bar during Dish Selection */}
      {step === "select" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface/95 backdrop-blur-sm p-3.5">
          <div className="mx-auto flex max-w-2xl flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              size="lg"
              fullWidth
              onClick={() => setStep("review")}
            >
              {selectedItems.length > 0
                ? `Continue with ${selectedItems.length} ${
                    selectedItems.length === 1 ? "dish" : "dishes"
                  }`
                : "Continue without selecting dishes"}
              <ArrowRight className="h-4 w-4" />
            </Button>
            {selectedItems.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setSelectedIds([]);
                  setStep("review");
                }}
              >
                Skip dishes
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
