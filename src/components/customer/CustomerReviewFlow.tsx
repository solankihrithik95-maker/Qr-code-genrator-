"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AGENCY_NAME, AGENCY_WEBSITE_URL, PRODUCT_NAME } from "@/lib/brand";
import {
  EXPERIENCE_HIGHLIGHTS,
  MAX_HIGHLIGHT_SELECTION,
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
  type QrFlowMode,
  type QrPlacementSource,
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

function generateClientUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "00000000-0000-4000-8000-000000000000";
}

type DinerStep = "home" | "menu" | "review";

export function CustomerReviewFlow({
  data,
  initialSeed = 0,
  qrSource = "unknown",
  publicAiEnabled = false,
}: {
  data: PublicRestaurantData;
  initialSeed?: number;
  qrSource?: QrPlacementSource;
  publicAiEnabled?: boolean;
}) {
  const { restaurant, categories, items } = data;
  const hasActiveDishes = useMemo(
    () => items.some((item) => item.is_active),
    [items],
  );

  const [step, setStep] = useState<DinerStep>(
    hasActiveDishes ? "home" : "review",
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [language, setLanguage] = useState<ReviewLanguage>(
    restaurant.default_language,
  );
  const [highlightIds, setHighlightIds] = useState<ExperienceHighlightId[]>([]);
  const [experienceNote, setExperienceNote] = useState("");
  const [variationSeed, setVariationSeed] = useState(initialSeed);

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
      sessionIdRef.current = generateClientUuid();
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
      options?: {
        flowMode?: QrFlowMode;
        includeSession?: boolean;
        clientEventId?: string;
      },
    ) => {
      const payload: Record<string, unknown> = {
        restaurantSlug: restaurant.slug,
        eventType,
        source: qrSource,
        clientEventId: options?.clientEventId ?? generateClientUuid(),
      };

      if (options?.flowMode) {
        payload.flowMode = options.flowMode;
      }

      // Sync minimal non-PII session metadata only (selected dishes & language; no raw draft text)
      if (options?.includeSession && !sessionLoggedRef.current) {
        sessionLoggedRef.current = true;
        payload.sessionId = getSessionId();
        payload.selectedItemIds = selectedIds;
        payload.language = language;
      }

      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify(payload),
      }).catch(() => {
        // Non-blocking telemetry never slows down or blocks the diner
      });
    },
    [restaurant.slug, qrSource, selectedIds, language],
  );

  useEffect(() => {
    if (scanLoggedRef.current) return;
    scanLoggedRef.current = true;

    try {
      const storageKey = `qr_scanned_${restaurant.slug}_${qrSource}`;
      if (window.sessionStorage.getItem(storageKey)) {
        return;
      }
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage restrictions in private webviews
    }

    logEvent("qr_scan");
  }, [restaurant.slug, qrSource, logEvent]);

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
        : prev.length < MAX_HIGHLIGHT_SELECTION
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
    setVariationSeed((prev) => pickDifferentSeed(prev));
    setStep("review");
  }

  async function handlePolishWithAi() {
    const trimmedNote = experienceNote.trim();
    if (!trimmedNote && highlightIds.length === 0) {
      setPolishNotice(
        "Share a short note or tap a quick tag first so formatting keeps your real feedback.",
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
          "Formatting service is busy right now — your instant draft below is ready to edit and copy.",
        );
      }
    } catch {
      setPolishNotice(
        "Network busy — your instant draft below is ready to edit and copy.",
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
    publicAiEnabled &&
    (experienceNote.trim().length > 0 || highlightIds.length > 0);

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
                View our menu or share an honest Google review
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
        {step === "home" ? (
          <div className="space-y-4">
            <p className="text-sm font-medium text-ink-muted">
              Choose what you&apos;d like to do today:
            </p>

            {/* Equal-prominence two-choice first screen */}
            <div className="grid gap-3 sm:grid-cols-2">
              {googleUrlCheck.valid ? (
                <a
                  href={googleUrlCheck.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logEvent("google_link_opened", { flowMode: "direct" })
                  }
                  className="flex flex-col justify-between rounded-2xl border border-border-strong bg-surface p-5 shadow-xs transition-colors hover:border-brand hover:bg-brand-soft/30"
                >
                  <div className="space-y-2">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <ExternalLink className="h-5 w-5" />
                    </div>
                    <h2 className="text-base font-bold text-ink">
                      Write an honest Google review
                    </h2>
                    <p className="text-xs leading-relaxed text-ink-muted">
                      Open Google Reviews directly in 1 tap and share your visit
                      in your own words.
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
                    Write on Google
                    <ExternalLink className="h-3.5 w-3.5" />
                  </span>
                </a>
              ) : (
                <Card>
                  <CardContent className="p-5 text-xs text-ink-muted">
                    Direct Google review link is not configured yet.
                  </CardContent>
                </Card>
              )}

              <button
                type="button"
                onClick={() => setStep("menu")}
                className="flex flex-col justify-between rounded-2xl border border-border-strong bg-surface p-5 text-left shadow-xs transition-colors hover:border-brand hover:bg-surface-muted/40 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-ink">
                    <UtensilsCrossed className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-bold text-ink">View menu</h2>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    Browse all categories and dishes, or tap items you had to
                    include them in a review note.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                  Browse Dishes
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>

            {/* Clearly optional third action: Guided review wording */}
            <Card className="border-dashed border-border-strong bg-surface/70">
              <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-ink flex items-center gap-1.5">
                    <MessageSquarePlus className="h-4 w-4 text-brand" />
                    Need help putting your review into words? (Optional)
                  </p>
                  <p className="text-xs text-ink-muted">
                    Jot a quick note in English, Hindi, or Hinglish and copy it
                    to Google—your own meaning stays intact.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  className="shrink-0"
                  onClick={() => handleContinueToReview(false)}
                >
                  Help me put it into words
                </Button>
              </CardContent>
            </Card>

            <div className="flex items-start gap-2.5 rounded-2xl bg-surface p-3.5 text-xs text-ink-muted border border-border-subtle">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <p>
                Every diner receives equal access to Google Reviews. You always
                choose what to write and whether to post.
              </p>
            </div>
          </div>
        ) : step === "menu" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep("home")}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>

              {googleUrlCheck.valid && (
                <a
                  href={googleUrlCheck.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logEvent("google_link_opened", { flowMode: "direct" })
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/15 transition-colors"
                >
                  Write on Google
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Menu ({items.filter((i) => i.is_active).length} items)
                </p>
                <p className="text-xs text-ink-muted">
                  Tap dishes you tried if you&apos;d like to mention them in an
                  optional draft.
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
                  {selectedItems.length > 0
                    ? "Change dishes"
                    : "Browse menu / pick dishes"}
                </button>
              ) : (
                <span />
              )}

              {googleUrlCheck.valid && (
                <a
                  href={googleUrlCheck.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logEvent("google_link_opened", { flowMode: "direct" })
                  }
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

                {/* Guest's Own Words First */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="customer_experience_note"
                      className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      1. Anything you liked or wish was better?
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
                    placeholder="e.g., Dosa crispy tha, chutney thodi watery thi (formatted locally, never saved to analytics)"
                    className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                  />
                </div>

                {/* Balanced Quick Tags (Optional, up to MAX_HIGHLIGHT_SELECTION) */}
                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      2. Optional quick tags (tap up to {MAX_HIGHLIGHT_SELECTION})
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
              </CardContent>
            </Card>

            {polishNotice && (
              <StatusBanner tone="info">{polishNotice}</StatusBanner>
            )}

            {/* Require guest sentiment/note before showing a draft */}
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
                    flowMode: "assisted",
                    includeSession: true,
                  })
                }
                onOpenGoogleLink={() =>
                  logEvent("google_link_opened", {
                    flowMode: "assisted",
                    includeSession: true,
                  })
                }
              />
            ) : (
              <Card className="border-dashed border-border-strong">
                <CardContent className="p-5 space-y-3 text-center">
                  <p className="text-sm font-medium text-ink">
                    {selectedItems.length > 0
                      ? "Dishes selected! Share a short note or tap a tag above to build a draft—or write straight on Google."
                      : "Write a short note or tap a quick tag above to draft your review, or write directly on Google."}
                  </p>
                  {googleUrlCheck.valid && (
                    <a
                      href={googleUrlCheck.normalizedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        logEvent("google_link_opened", { flowMode: "direct" })
                      }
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
                Every guest receives equal access to Google Reviews. Edit freely
                and post only if you choose.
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

      {/* Sticky Bottom Action Bar during Menu Browsing */}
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
                ? `Add Review Note (${selectedItems.length} ${
                    selectedItems.length === 1 ? "dish" : "dishes"
                  })`
                : "Write Review in Your Words"}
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
