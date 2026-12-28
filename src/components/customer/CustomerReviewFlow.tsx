"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  ExternalLink,
  MapPin,
  MessageSquarePlus,
  Phone,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AGENCY_NAME, AGENCY_WEBSITE_URL, PRODUCT_NAME } from "@/lib/brand";
import {
  getPhotoCreditsForItems,
  isIllustrativeMenuPhoto,
} from "@/lib/data/photo-credits";
import {
  EXPERIENCE_HIGHLIGHTS,
  MAX_HIGHLIGHT_SELECTION,
  type ExperienceHighlightId,
} from "@/lib/reviews/highlights";
import { composeInstantDraft } from "@/lib/reviews/instant-draft";
import { resolveRestaurantMenuTheme } from "@/lib/themes/menu-themes";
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
import { MenuPhotoTile } from "./MenuPhotoTile";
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

type DinerTab = "menu" | "review";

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
  const theme = useMemo(
    () =>
      resolveRestaurantMenuTheme(
        restaurant.theme_preset,
        restaurant.theme_config,
      ),
    [restaurant.theme_preset, restaurant.theme_config],
  );

  const hasActiveDishes = useMemo(
    () => items.some((item) => item.is_active),
    [items],
  );

  const heroImages = useMemo(
    () => restaurant.theme_config?.heroImages ?? [],
    [restaurant.theme_config],
  );

  const hasIllustrativeHeroImages = useMemo(
    () => heroImages.some((src) => isIllustrativeMenuPhoto(src)),
    [heroImages],
  );

  const photoCredits = useMemo(
    () =>
      getPhotoCreditsForItems([
        ...items.map((item) => item.image_url),
        ...heroImages,
      ]),
    [items, heroImages],
  );

  const [step, setStep] = useState<DinerTab>(hasActiveDishes ? "menu" : "review");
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
        // Non-blocking telemetry never blocks diner flow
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
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function handlePolishWithAi() {
    const trimmedNote = experienceNote.trim();
    if (!trimmedNote && highlightIds.length === 0) {
      setPolishNotice(
        "Tap a quick reaction chip or share a short note first so wording reflects your real visit.",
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
          "Formatting service is busy right now — your instant draft below is ready to copy.",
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
    publicAiEnabled &&
    (experienceNote.trim().length > 0 || highlightIds.length > 0);

  const badges = restaurant.highlights_badges ?? [];
  const footerNotes = restaurant.footer_notes ?? [];

  return (
    <div
      style={{ backgroundColor: theme.canvasBg, color: theme.inkHex }}
      className="min-h-screen flex flex-col"
    >
      {/* Restaurant Brand Cover Card */}
      <header
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderHex,
        }}
        className="border-b shadow-xs"
      >
        <div
          style={{ backgroundColor: theme.primaryHex }}
          className="h-2 w-full"
        />

        <div className="mx-auto max-w-2xl px-4 py-4 space-y-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {restaurant.logo_url ? (
              <MenuPhotoTile
                src={restaurant.logo_url}
                alt={`${restaurant.name} logo`}
                width={64}
                height={64}
                prioritize
                theme={theme}
                className="h-16 w-16 shrink-0 rounded-2xl bg-white p-0.5 shadow-xs"
                imgClassName="rounded-xl object-cover"
              />
            ) : (
              <div
                style={{
                  backgroundColor: theme.primaryHex,
                  color: theme.primaryText,
                }}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-lg font-bold shadow-xs"
              >
                {initials || "QR"}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
                {restaurant.name}
              </h1>
              {restaurant.theme_config?.subtitleBadge && (
                <p
                  style={{ color: theme.primaryHex }}
                  className="text-xs font-bold uppercase tracking-wider"
                >
                  {restaurant.theme_config.subtitleBadge}
                </p>
              )}
              {restaurant.description && (
                <p
                  style={{ color: theme.mutedHex }}
                  className="mt-0.5 text-xs sm:text-sm leading-snug"
                >
                  {restaurant.description}
                </p>
              )}
            </div>
          </div>

          {/* Direct Google link + Badges + Timings + Delivery Call */}
          {(googleUrlCheck.valid ||
            badges.length > 0 ||
            restaurant.timings ||
            restaurant.phone) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {googleUrlCheck.valid && (
                <a
                  href={googleUrlCheck.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logEvent("google_link_opened", { flowMode: "direct" })
                  }
                  style={{
                    backgroundColor: theme.accentHex,
                    color: "#FFFFFF",
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-opacity hover:opacity-90 shadow-2xs"
                >
                  Write on Google
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              {badges.map((badgeLabel) => (
                <span
                  key={badgeLabel}
                  style={{
                    backgroundColor: theme.primaryHex,
                    color: theme.primaryText,
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold"
                >
                  {badgeLabel}
                </span>
              ))}

              {restaurant.timings && (
                <span
                  style={{
                    backgroundColor: theme.cardAltBg,
                    color: theme.inkHex,
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                >
                  <Clock className="h-3 w-3" />
                  {restaurant.timings}
                </span>
              )}

              {restaurant.phone && (
                <a
                  href={`tel:${restaurant.phone.replace(/[^\d+]/g, "")}`}
                  style={{
                    backgroundColor: theme.cardAltBg,
                    color: theme.inkHex,
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold hover:underline"
                >
                  <Phone className="h-3 w-3" />
                  {restaurant.phone}
                </a>
              )}
            </div>
          )}

          {restaurant.address && (
            <p
              style={{ color: theme.mutedHex }}
              className="flex items-start gap-1.5 text-[11px]"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{restaurant.address}</span>
            </p>
          )}

          {/* Optional Signature Photo Gallery (Prioritized on first mobile render) */}
          {heroImages.length > 0 && step === "menu" && (
            <div className="space-y-1.5 pt-1">
              <div className="grid grid-cols-4 gap-2">
                {heroImages.slice(0, 4).map((src, idx) => (
                  <MenuPhotoTile
                    key={`${src}-${idx}`}
                    src={src}
                    alt={`${restaurant.name} specialty dish ${idx + 1}`}
                    width={160}
                    height={120}
                    prioritize
                    illustrative={isIllustrativeMenuPhoto(src)}
                    showSampleBadge={false}
                    theme={theme}
                    className="aspect-[4/3] rounded-xl shadow-2xs"
                  />
                ))}
              </div>
              {hasIllustrativeHeroImages && (
                <p
                  style={{ color: theme.mutedHex }}
                  className="text-[11px] leading-snug"
                >
                  Sample food photos shown for illustration — actual serving may vary.
                </p>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          "mx-auto w-full max-w-2xl flex-1 px-4 py-4",
          step === "menu" ? "pb-32" : "pb-10",
        )}
      >
        {/* Top Mode Switcher Bar */}
        {hasActiveDishes && (
          <div
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.borderHex,
            }}
            className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border p-1.5 shadow-xs"
          >
            <button
              type="button"
              onClick={() => setStep("menu")}
              style={
                step === "menu"
                  ? {
                      backgroundColor: theme.primaryHex,
                      color: theme.primaryText,
                    }
                  : { color: theme.mutedHex }
              }
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <UtensilsCrossed className="h-4 w-4" />
              Menu &amp; Prices
            </button>

            <button
              type="button"
              onClick={() => handleContinueToReview(false)}
              style={
                step === "review"
                  ? {
                      backgroundColor: theme.primaryHex,
                      color: theme.primaryText,
                    }
                  : { color: theme.mutedHex }
              }
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Review Assistant</span>
              {selectedItems.length > 0 && (
                <span className="rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] leading-none">
                  {selectedItems.length}
                </span>
              )}
            </button>
          </div>
        )}

        {step === "menu" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                style={{ color: theme.mutedHex }}
                className="text-xs font-medium"
              >
                Tap dishes you enjoyed to include them in a quick Google review.
              </p>
              {selectedItems.length > 0 && (
                <Badge variant="brand">
                  {selectedItems.length} selected for review
                </Badge>
              )}
            </div>

            {selectedItems.length > 0 && (
              <div
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.primaryHex,
                }}
                className="flex flex-wrap gap-1.5 rounded-2xl border p-3"
              >
                {selectedItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    style={{
                      backgroundColor: theme.badgeBg,
                      color: theme.badgeText,
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer"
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
              theme={theme}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {hasActiveDishes ? (
                <button
                  type="button"
                  onClick={() => setStep("menu")}
                  style={{
                    backgroundColor: theme.surfaceBg,
                    borderColor: theme.borderHex,
                    color: theme.inkHex,
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <UtensilsCrossed className="h-3.5 w-3.5" />
                  {selectedItems.length > 0
                    ? `Change dishes (${selectedItems.length})`
                    : "Browse menu / add dishes"}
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
                  style={{ color: theme.primaryHex }}
                  className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                >
                  Write on Google directly
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {/* 1-Screen Instant Builder */}
            <Card>
              <CardContent className="p-4 sm:p-5 space-y-4">
                {selectedItems.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleItem(item.id)}
                        style={{
                          backgroundColor: theme.badgeBg,
                          color: theme.badgeText,
                        }}
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer"
                      >
                        {item.name}
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Language Selector */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Review Language
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {REVIEW_LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => handleLanguageChange(lang)}
                        style={
                          language === lang
                            ? {
                                backgroundColor: theme.primaryHex,
                                borderColor: theme.primaryHex,
                                color: theme.primaryText,
                              }
                            : undefined
                        }
                        className={cn(
                          "min-h-11 rounded-xl border px-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                          language !== lang &&
                            "border-border-strong bg-surface text-ink hover:bg-surface-muted",
                        )}
                      >
                        {LANGUAGE_LABELS[lang]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Reaction Chips First (1 tap builds natural text in 0ms) */}
                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      1. How was your visit? (Tap 1–{MAX_HIGHLIGHT_SELECTION}{" "}
                      reactions)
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
                          style={
                            active
                              ? {
                                  backgroundColor: theme.primaryHex,
                                  borderColor: theme.primaryHex,
                                  color: theme.primaryText,
                                }
                              : undefined
                          }
                          className={cn(
                            "rounded-full border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer",
                            !active &&
                              "border-border-strong bg-canvas text-ink hover:bg-surface-muted",
                          )}
                        >
                          {active ? `✓ ${chip.label}` : `+ ${chip.label}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Custom Note */}
                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="customer_experience_note"
                      className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      2. Or write a short line in your own words (Optional)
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
                    placeholder="e.g., Dosa crispy tha, chutney thodi watery thi..."
                    className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                  />
                </div>
              </CardContent>
            </Card>

            {polishNotice && (
              <StatusBanner tone="info">{polishNotice}</StatusBanner>
            )}

            {/* Instant 0ms Draft Card (Requires at least 1 reaction chip OR custom note) */}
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
                      ? "Dishes selected! Tap 1 quick reaction above (or type a quick note) to build your draft instantly."
                      : "Tap a reaction above or write a quick note to draft your review—or post directly on Google."}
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
                and decide what to post.
              </p>
            </div>
          </div>
        )}

        {/* Outlet House Notes (if configured on menu card) */}
        {footerNotes.length > 0 && (
          <div
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.borderHex,
              color: theme.mutedHex,
            }}
            className="mt-6 rounded-2xl border p-4 text-xs space-y-1"
          >
            <p
              style={{ color: theme.inkHex }}
              className="font-bold uppercase tracking-wider text-[11px]"
            >
              Please Note
            </p>
            <ul className="list-disc pl-4 space-y-0.5">
              {footerNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </main>

      {/* Subtle Motive Media Brand Footer */}
      <footer
        style={{ color: theme.mutedHex }}
        className={cn(
          "pt-2 text-center text-[11px] space-y-2",
          step === "menu" ? "pb-32" : "pb-6",
        )}
      >
        <div>
          Powered by{" "}
          <a
            href={AGENCY_WEBSITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline underline-offset-2"
          >
            {PRODUCT_NAME} • {AGENCY_NAME}
          </a>
        </div>

        {photoCredits.length > 0 && (
          <details className="mx-auto max-w-md px-4 text-[10px]">
            <summary className="cursor-pointer opacity-75 hover:opacity-100">
              Photo credits ({photoCredits.length} CC-licensed illustrative photos)
            </summary>
            <ul
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderHex,
              }}
              className="mt-2 rounded-xl border p-2.5 text-left space-y-1 max-h-44 overflow-y-auto"
            >
              {photoCredits.map((credit) => (
                <li key={credit.imageUrl}>
                  <span className="font-semibold">{credit.dishLabel}:</span>{" "}
                  <a
                    href={credit.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    {credit.author}
                  </a>{" "}
                  (
                  <a
                    href={credit.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    {credit.license}
                  </a>
                  )
                </li>
              ))}
            </ul>
          </details>
        )}
      </footer>

      {/* Sticky Bottom Review Dock during Menu Browsing */}
      {step === "menu" && (
        <div
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.borderHex,
          }}
          className="fixed inset-x-0 bottom-0 z-20 border-t p-3 shadow-md"
        >
          <div className="mx-auto flex max-w-2xl items-center gap-2">
            <button
              type="button"
              onClick={() => handleContinueToReview(false)}
              style={{
                backgroundColor: theme.primaryHex,
                color: theme.primaryText,
              }}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-bold shadow-xs transition-opacity hover:opacity-95 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {selectedItems.length > 0
                  ? `Draft Review (${selectedItems.length} ${
                      selectedItems.length === 1 ? "dish" : "dishes"
                    }) →`
                  : "Share a Quick Google Review (10s) →"}
              </span>
            </button>
            {selectedItems.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="shrink-0"
                onClick={() => setSelectedIds([])}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
