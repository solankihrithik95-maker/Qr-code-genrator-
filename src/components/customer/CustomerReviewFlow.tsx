"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AGENCY_NAME, AGENCY_WEBSITE_URL, PRODUCT_NAME } from "@/lib/brand";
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

type DinerStep = "entry" | "dishes" | "write";

export function CustomerReviewFlow({ data }: { data: PublicRestaurantData }) {
  const { restaurant, categories, items } = data;

  const [step, setStep] = useState<DinerStep>("entry");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [language, setLanguage] = useState<ReviewLanguage>(
    restaurant.default_language,
  );
  const [experienceNote, setExperienceNote] = useState("");
  const [noteValidationError, setNoteValidationError] = useState<string | null>(
    null,
  );

  const [generating, setGenerating] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [generationSource, setGenerationSource] =
    useState<GenerationSource | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const scanLoggedRef = useRef(false);

  const logEvent = useCallback(
    (eventType: QrEventType) => {
      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          restaurantSlug: restaurant.slug,
          eventType,
        }),
      }).catch(() => {
        // Non-blocking telemetry should never interrupt the diner experience
      });
    },
    [restaurant.slug],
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
      // Ignore storage restriction in private webviews
    }

    logEvent("qr_scan");
  }, [restaurant.slug, logEvent]);

  const selectedItems = useMemo(() => {
    const idSet = new Set(selectedIds);
    return items.filter((item) => idSet.has(item.id));
  }, [items, selectedIds]);

  const hasActiveDishes = useMemo(
    () => items.some((item) => item.is_active),
    [items],
  );

  function toggleItem(itemId: string) {
    setSelectedIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : prev.length < 15
          ? [...prev, itemId]
          : prev,
    );
  }

  async function handleGenerateDraft() {
    const trimmedNote = experienceNote.trim();
    if (!trimmedNote) {
      setNoteValidationError(
        "Please share a few words about your visit first, or use Write on Google directly.",
      );
      return;
    }

    setNoteValidationError(null);
    setFallbackNotice(null);
    setGenerating(true);

    try {
      const response = await fetch("/api/reviews/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug: restaurant.slug,
          selectedItemIds: selectedIds,
          language,
          style: "short",
          experienceNote: trimmedNote,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        draftText?: string;
        generationSource?: GenerationSource;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.draftText) {
        // Never block the guest: preserve their exact words alongside the Google link
        setDraftText(trimmedNote);
        setGenerationSource(null);
        setFallbackNotice(
          "Draft helper is busy right now. Your exact words are kept below so you can copy and post directly on Google.",
        );
        return;
      }

      setDraftText(payload.draftText);
      setGenerationSource(payload.generationSource ?? "fallback");
    } catch {
      // Network or AI failure fallback: preserve original words cleanly
      setDraftText(trimmedNote);
      setGenerationSource(null);
      setFallbackNotice(
        "Could not reach the draft helper. Your exact words are kept below so you can copy and post directly on Google.",
      );
    } finally {
      setGenerating(false);
    }
  }

  const initials = restaurant.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const googleUrlCheck = validateGoogleReviewUrl(restaurant.google_review_url);

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Restaurant Brand & Branch Header */}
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
                Share your honest dining experience
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          "mx-auto w-full max-w-2xl flex-1 px-4 py-5",
          step === "dishes" ? "pb-28" : "pb-10",
        )}
      >
        {step === "entry" && (
          <div className="space-y-4">
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-lg font-bold tracking-tight text-ink">
                    Share your review on Google
                  </p>
                  <p className="text-sm text-ink-muted">
                    Choose the fastest way for you. Both options take you to{" "}
                    <span className="font-medium text-ink">
                      {restaurant.name}
                    </span>
                    &apos;s Google review page.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  {googleUrlCheck.valid ? (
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
                      <span>Write on Google</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : (
                    <StatusBanner tone="error">
                      This outlet&apos;s Google review link is not configured yet.
                    </StatusBanner>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    fullWidth
                    onClick={() =>
                      setStep(hasActiveDishes ? "dishes" : "write")
                    }
                  >
                    <MessageSquareText className="h-4 w-4 text-brand" />
                    <span>Help me put it into words</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid gap-2.5 pt-1 text-xs text-ink-muted sm:grid-cols-2">
                  <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                    <p className="font-semibold text-ink">Write on Google</p>
                    <p className="mt-0.5">
                      Best if you already know what to write. Opens Google in 1
                      tap.
                    </p>
                  </div>
                  <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                    <p className="font-semibold text-ink">
                      Help me put it into words
                    </p>
                    <p className="mt-0.5">
                      Quickly turn your note into English, Hindi, or Hinglish
                      text to edit and paste.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-start gap-2.5 rounded-2xl bg-surface p-4 text-xs text-ink-muted border border-border-subtle">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <p>
                Every guest receives equal access to Google Reviews. You choose
                what to write and whether to post—no rewards, ratings filters, or
                login required.
              </p>
            </div>
          </div>
        )}

        {step === "dishes" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep("entry")}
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
                  onClick={() => logEvent("google_link_opened")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  Write on Google instead
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">
                  What did you order today? (Optional)
                </p>
                <p className="text-xs text-ink-muted">
                  Tap dishes you had—or skip straight to sharing your visit note.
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
        )}

        {step === "write" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep(hasActiveDishes ? "dishes" : "entry")}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                {hasActiveDishes ? "Change selected dishes" : "Back"}
              </button>

              {googleUrlCheck.valid && (
                <a
                  href={googleUrlCheck.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => logEvent("google_link_opened")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  Write on Google instead
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-5 space-y-4">
                {selectedItems.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Dishes Mentioned
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedItems.map((item) => (
                        <Badge key={item.id} variant="brand">
                          {item.name}
                        </Badge>
                      ))}
                    </div>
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

                {/* Required Honest Guest Experience Input */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="customer_experience_note"
                      className="block text-sm font-semibold text-ink"
                    >
                      What would you like to share about your visit?
                    </label>
                    <span className="font-mono text-[11px] text-ink-subtle">
                      {experienceNote.trim().length}/240
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted">
                    Share what stood out or what could be better. We keep all of
                    your feedback intact without inventing praise.
                  </p>
                  <textarea
                    id="customer_experience_note"
                    rows={3}
                    maxLength={240}
                    value={experienceNote}
                    onChange={(e) => {
                      setExperienceNote(e.target.value);
                      if (noteValidationError && e.target.value.trim()) {
                        setNoteValidationError(null);
                      }
                    }}
                    placeholder="e.g., Dosa crispy tha, chutney thodi watery thi..."
                    className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                  />
                  {noteValidationError && (
                    <StatusBanner tone="warning">
                      {noteValidationError}
                    </StatusBanner>
                  )}
                </div>

                {/* 1-Tap Short Draft Button */}
                <Button
                  type="button"
                  size="lg"
                  fullWidth
                  loading={generating}
                  onClick={handleGenerateDraft}
                >
                  <Sparkles className="h-4 w-4" />
                  {draftText ? "Regenerate Short Draft" : "Create Short Draft"}
                </Button>
              </CardContent>
            </Card>

            {fallbackNotice && (
              <StatusBanner tone="warning">{fallbackNotice}</StatusBanner>
            )}

            {/* Editable Draft Result + Copy & Google Review Link Card */}
            {draftText && (
              <ReviewDraftCard
                restaurantName={restaurant.name}
                googleReviewUrl={restaurant.google_review_url}
                draftText={draftText}
                generationSource={generationSource}
                regenerating={generating}
                onChangeDraft={setDraftText}
                onRegenerate={handleGenerateDraft}
                onCopied={() => logEvent("review_copied")}
                onOpenGoogleLink={() => logEvent("google_link_opened")}
              />
            )}

            {/* Equal Access Policy Footer */}
            <div className="flex items-start gap-2.5 rounded-2xl bg-surface p-4 text-xs text-ink-muted border border-border-subtle">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div className="space-y-2 flex-1">
                <p>
                  Guests choose what to write and whether to post. Edit any text
                  freely so it reflects your genuine visit.
                </p>
                {googleUrlCheck.valid && (
                  <a
                    href={googleUrlCheck.normalizedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => logEvent("google_link_opened")}
                    className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                  >
                    Open Google Reviews directly
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Motive Media Brand Footer */}
      <footer
        className={cn(
          "pt-2 text-center text-[11px] text-ink-subtle",
          step === "dishes" ? "pb-28" : "pb-6",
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
      {step === "dishes" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface/95 backdrop-blur-sm p-3.5">
          <div className="mx-auto flex max-w-2xl flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              size="lg"
              fullWidth
              onClick={() => setStep("write")}
            >
              <UtensilsCrossed className="h-4 w-4" />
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
                  setStep("write");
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
