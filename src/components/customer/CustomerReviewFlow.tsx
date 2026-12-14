"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AGENCY_NAME, AGENCY_WEBSITE_URL, PRODUCT_NAME } from "@/lib/brand";
import {
  EXPERIENCE_HIGHLIGHTS,
  type ExperienceHighlightId,
} from "@/lib/reviews/highlights";
import { composeInstantDraft } from "@/lib/reviews/instant-draft";
import { validateGoogleReviewUrl } from "@/lib/validators/google-url";
import {
  LANGUAGE_LABELS,
  REVIEW_LANGUAGES,
  type GenerationSource,
  type PublicRestaurantData,
  type QrEventType,
  type ReviewLanguage,
} from "@/types/domain";
import { cn } from "@/lib/utils/cn";
import { Badge, Button, Card, CardContent, StatusBanner } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";
import { DishSelector } from "./DishSelector";
import { ReviewDraftCard } from "./ReviewDraftCard";

const VARIATION_POOL_SIZE = 24;

function pickDifferentSeed(previous: number): number {
  const next = Math.floor(Math.random() * VARIATION_POOL_SIZE);
  return next === previous ? (next + 1) % VARIATION_POOL_SIZE : next;
}

type DinerStep = "menu" | "review";

export function CustomerReviewFlow({
  data,
  initialSeed = 0,
}: {
  data: PublicRestaurantData;
  initialSeed?: number;
}) {
  const { restaurant, categories, items } = data;
  const hasActiveDishes = useMemo(
    () => items.some((item) => item.is_active),
    [items],
  );

  const [step, setStep] = useState<DinerStep>(
    hasActiveDishes ? "menu" : "review",
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [language, setLanguage] = useState<ReviewLanguage>(
    restaurant.default_language,
  );
  const [highlightIds, setHighlightIds] = useState<ExperienceHighlightId[]>([]);
  const [experienceNote, setExperienceNote] = useState("");
  const [variationSeed, setVariationSeed] = useState(initialSeed);

  // Manual edits or optional AI-polished output override the live 0ms instant draft
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const [generationSource, setGenerationSource] =
    useState<GenerationSource | "instant">("instant");
  const [polishing, setPolishing] = useState(false);
  const [polishNotice, setPolishNotice] = useState<string | null>(null);

  const scanLoggedRef = useRef(false);
  const sessionLoggedRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);

  function getSessionId(): string {
    if (!sessionIdRef.current) {
      sessionIdRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : "00000000-0000-4000-8000-000000000000";
    }
    return sessionIdRef.current;
  }

  const selectedItems = useMemo(() => {
    const idSet = new Set(selectedIds);
    return items.filter((item) => idSet.has(item.id));
  }, [items, selectedIds]);

  const instantDraft = useMemo(
    () =>
      composeInstantDraft({
        restaurantName: restaurant.name,
        dishNames: selectedItems.map((item) => item.name),
        language,
        highlightIds,
        experienceNote,
        variationSeed,
      }),
    [
      restaurant.name,
      selectedItems,
      language,
      highlightIds,
      experienceNote,
      variationSeed,
    ],
  );

  const displayedDraft = customDraft !== null ? customDraft : instantDraft;

  const logEvent = useCallback(
    (
      eventType: QrEventType,
      options?: { includeSessionDraft?: boolean; draftSnapshot?: string },
    ) => {
      const payload: Record<string, unknown> = {
        restaurantSlug: restaurant.slug,
        eventType,
      };

      if (
        options?.includeSessionDraft &&
        options.draftSnapshot &&
        !sessionLoggedRef.current
      ) {
        sessionLoggedRef.current = true;
        payload.sessionId = getSessionId();
        payload.selectedItemIds = selectedIds;
        payload.language = language;
        payload.draftText = options.draftSnapshot.slice(0, 600);
      }

      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify(payload),
      }).catch(() => {
        // Non-blocking telemetry never slows down the diner
      });
    },
    [restaurant.slug, selectedIds, language],
  );

  useEffect(() => {
    if (scanLoggedRef.current) return;
    scanLoggedRef.current = true;

    try {
      const storageKey = `qr_scanned_${restaurant.slug}`;
      if (window.sessionStorage.getItem(storageKey)) {
        return;
      }
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage restrictions in private webviews
    }

    logEvent("qr_scan");
  }, [restaurant.slug, logEvent]);

  function resetOverrideToInstant() {
    setCustomDraft(null);
    setGenerationSource("instant");
    setPolishNotice(null);
  }

  function toggleItem(itemId: string) {
    resetOverrideToInstant();
    setSelectedIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : prev.length < 15
          ? [...prev, itemId]
          : prev,
    );
  }

  function toggleHighlight(id: ExperienceHighlightId) {
    resetOverrideToInstant();
    setHighlightIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 4
          ? [...prev, id]
          : prev,
    );
  }

  function handleLanguageChange(nextLang: ReviewLanguage) {
    resetOverrideToInstant();
    setLanguage(nextLang);
  }

  function handleShuffleWording() {
    resetOverrideToInstant();
    setVariationSeed((prev) => pickDifferentSeed(prev));
  }

  function handleContinueToReview(clearDishes = false) {
    resetOverrideToInstant();
    if (clearDishes) {
      setSelectedIds([]);
    }
    // Always serve fresh draft wording each time dishes are selected/confirmed
    setVariationSeed((prev) => pickDifferentSeed(prev));
    setStep("review");
  }

  async function handlePolishWithAi() {
    const trimmedNote = experienceNote.trim();
    if (!trimmedNote && highlightIds.length === 0) {
      setPolishNotice(
        "Tap a quick highlight above or add a short note first so AI keeps your real feedback.",
      );
      return;
    }

    setPolishNotice(null);
    setPolishing(true);

    try {
      const response = await fetch("/api/reviews/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug: restaurant.slug,
          selectedItemIds: selectedIds,
          language,
          style: "short",
          highlightIds,
          experienceNote: trimmedNote || undefined,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        draftText?: string;
        generationSource?: GenerationSource;
      };

      if (response.ok && payload.ok && payload.draftText) {
        setCustomDraft(payload.draftText);
        setGenerationSource(payload.generationSource ?? "fallback");
      } else {
        setPolishNotice(
          "AI polish is busy right now — your instant draft below is ready to copy.",
        );
      }
    } catch {
      setPolishNotice(
        "Network busy — your instant draft below is ready to copy.",
      );
    } finally {
      setPolishing(false);
    }
  }

  const initials = restaurant.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const googleUrlCheck = validateGoogleReviewUrl(restaurant.google_review_url);
  const canPolishWithAi =
    experienceNote.trim().length > 0 || highlightIds.length > 0;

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
                Tap what you ordered & share your review in 10 seconds
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          "mx-auto w-full max-w-2xl flex-1 px-4 py-4",
          step === "menu" ? "pb-28" : "pb-10",
        )}
      >
        {step === "menu" ? (
          <div className="space-y-4">
            {/* Direct 1-Tap Google Shortcut (never blocks fast diners) */}
            {googleUrlCheck.valid && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface px-3.5 py-2.5">
                <p className="text-xs text-ink-muted">
                  Already know what to write?
                </p>
                <a
                  href={googleUrlCheck.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => logEvent("google_link_opened")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/15 transition-colors"
                >
                  Write on Google
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">
                  1. Tap what you ordered
                </p>
                <p className="text-xs text-ink-muted">
                  Pick dishes for an instant review draft—or skip ahead.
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {hasActiveDishes ? (
                <button
                  type="button"
                  onClick={() => setStep("menu")}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Change dishes
                </button>
              ) : (
                <span />
              )}

              {googleUrlCheck.valid && (
                <a
                  href={googleUrlCheck.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => logEvent("google_link_opened")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  Write on Google directly
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {/* Instant 0ms Builder Controls */}
            <Card>
              <CardContent className="p-4 sm:p-5 space-y-4">
                {selectedItems.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedItems.map((item) => (
                      <Badge key={item.id} variant="brand">
                        {item.name}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Language Selector (Instant 0ms switch) */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Language
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {REVIEW_LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => handleLanguageChange(lang)}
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

                {/* 1-Tap Honest Experience Chips */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      2. How was it? (Tap 1–2 highlights)
                    </p>
                    {highlightIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          resetOverrideToInstant();
                          setHighlightIds([]);
                        }}
                        className="text-[11px] font-medium text-ink-subtle hover:text-ink cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {EXPERIENCE_HIGHLIGHTS.map((chip) => {
                      const active = highlightIds.includes(chip.id);
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => toggleHighlight(chip.id)}
                          aria-pressed={active}
                          className={cn(
                            "rounded-full border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer",
                            active
                              ? "border-brand bg-brand text-white shadow-xs"
                              : "border-border-strong bg-canvas text-ink hover:bg-surface-muted",
                          )}
                        >
                          {active ? `✓ ${chip.label}` : `+ ${chip.label}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Quick Custom Note + Optional AI Polish */}
                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="customer_experience_note"
                      className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      Anything specific to add? (Optional)
                    </label>
                    {canPolishWithAi && (
                      <button
                        type="button"
                        disabled={polishing}
                        onClick={handlePolishWithAi}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand/15 disabled:opacity-50 cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {polishing ? "Polishing..." : "Polish with AI"}
                      </button>
                    )}
                  </div>
                  <textarea
                    id="customer_experience_note"
                    rows={2}
                    maxLength={240}
                    value={experienceNote}
                    onChange={(e) => {
                      resetOverrideToInstant();
                      setExperienceNote(e.target.value);
                    }}
                    placeholder="Optional: e.g., Pizza momo crispy tha, wait thoda lamba tha..."
                    className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                  />
                </div>
              </CardContent>
            </Card>

            {polishNotice && (
              <StatusBanner tone="info">{polishNotice}</StatusBanner>
            )}

            {/* Instant 0ms Draft Card (Always ready when dishes, highlights, or note exist) */}
            {displayedDraft ? (
              <ReviewDraftCard
                restaurantName={restaurant.name}
                googleReviewUrl={restaurant.google_review_url}
                draftText={displayedDraft}
                generationSource={generationSource}
                regenerating={polishing}
                onChangeDraft={(nextText) => {
                  setCustomDraft(nextText);
                }}
                onRegenerate={handleShuffleWording}
                onCopied={() =>
                  logEvent("review_copied", {
                    includeSessionDraft: true,
                    draftSnapshot: displayedDraft,
                  })
                }
                onOpenGoogleLink={() =>
                  logEvent("google_link_opened", {
                    includeSessionDraft: true,
                    draftSnapshot: displayedDraft,
                  })
                }
              />
            ) : (
              <Card className="border-dashed border-border-strong">
                <CardContent className="p-5 space-y-3 text-center">
                  <p className="text-sm font-medium text-ink">
                    Tap any highlight chip above (or type a quick note) to build
                    your review instantly.
                  </p>
                  {googleUrlCheck.valid && (
                    <a
                      href={googleUrlCheck.normalizedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => logEvent("google_link_opened")}
                      className={buttonClasses({
                        variant: "primary",
                        size: "lg",
                        fullWidth: true,
                      })}
                    >
                      <span>Write Directly on Google</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Equal Access Policy Footer */}
            <div className="flex items-start gap-2.5 rounded-2xl bg-surface p-3.5 text-xs text-ink-muted border border-border-subtle">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <p>
                Every guest receives equal access to Google Reviews. Edit the
                draft freely so it reflects your honest visit.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Motive Media Brand Footer */}
      <footer
        className={cn(
          "pt-2 text-center text-[11px] text-ink-subtle",
          step === "menu" ? "pb-28" : "pb-6",
        )}
      >
        Powered by{" "}
        <a
          href={AGENCY_WEBSITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-ink-muted hover:text-ink underline underline-offset-2"
        >
          {PRODUCT_NAME} • {AGENCY_NAME}
        </a>
      </footer>

      {/* Sticky Bottom Action Bar during Dish Selection */}
      {step === "menu" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface/95 backdrop-blur-sm p-3.5">
          <div className="mx-auto flex max-w-2xl flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              size="lg"
              fullWidth
              onClick={() => handleContinueToReview(false)}
            >
              <UtensilsCrossed className="h-4 w-4" />
              {selectedItems.length > 0
                ? `Next: Write Review (${selectedItems.length} ${
                    selectedItems.length === 1 ? "dish" : "dishes"
                  })`
                : "Skip Dishes & Write Review"}
              <ArrowRight className="h-4 w-4" />
            </Button>
            {selectedItems.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => handleContinueToReview(true)}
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
