"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, ImagePlus, Trash2 } from "lucide-react";
import { uploadRestaurantAsset } from "@/lib/supabase/storage";
import { normalizeSlug } from "@/lib/utils/slug";
import { validateGoogleReviewUrl } from "@/lib/validators/google-url";
import {
  LANGUAGE_LABELS,
  REVIEW_LANGUAGES,
  type Restaurant,
  type ReviewLanguage,
} from "@/types/domain";
import {
  toggleRestaurantPublicEnabledAction,
  updateRestaurantLogoUrlAction,
  updateRestaurantSettingsAction,
} from "@/app/dashboard/settings/actions";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  StatusBanner,
} from "@/components/ui";

export function RestaurantSettingsForm({
  restaurant,
}: {
  restaurant: Restaurant;
}) {
  const router = useRouter();

  const [name, setName] = useState(restaurant.name);
  const [slug, setSlug] = useState(restaurant.slug);
  const [description, setDescription] = useState(restaurant.description ?? "");
  const [googleReviewUrl, setGoogleReviewUrl] = useState(
    restaurant.google_review_url,
  );
  const [defaultLanguage, setDefaultLanguage] = useState<ReviewLanguage>(
    restaurant.default_language,
  );
  const [logoUrl, setLogoUrl] = useState<string | null>(restaurant.logo_url);
  const [publicEnabled, setPublicEnabled] = useState<boolean>(
    restaurant.public_enabled !== false,
  );

  const [saving, setSaving] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"name" | "slug" | "description" | "google_review_url", string>>
  >({});

  const urlCheck = validateGoogleReviewUrl(googleReviewUrl);

  async function handleLogoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatusMessage(null);
    setUploadingLogo(true);
    try {
      const uploaded = await uploadRestaurantAsset(restaurant.id, "logo", file);
      if (!uploaded.ok) {
        setStatusMessage({ tone: "error", text: uploaded.error });
        return;
      }

      const result = await updateRestaurantLogoUrlAction(uploaded.publicUrl);
      if (!result.ok) {
        setStatusMessage({ tone: "error", text: result.message });
        return;
      }

      setLogoUrl(uploaded.publicUrl);
      setStatusMessage({ tone: "success", text: result.message });
      router.refresh();
    } catch {
      setStatusMessage({
        tone: "error",
        text: "Unexpected error while uploading logo.",
      });
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleRemoveLogo() {
    setStatusMessage(null);
    setUploadingLogo(true);
    try {
      const result = await updateRestaurantLogoUrlAction(null);
      if (!result.ok) {
        setStatusMessage({ tone: "error", text: result.message });
        return;
      }
      setLogoUrl(null);
      setStatusMessage({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleTogglePublicEnabled() {
    setStatusMessage(null);
    setTogglingPause(true);
    try {
      const next = !publicEnabled;
      const result = await toggleRestaurantPublicEnabledAction(next);
      if (!result.ok) {
        setStatusMessage({ tone: "error", text: result.message });
        return;
      }
      setPublicEnabled(next);
      setStatusMessage({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setTogglingPause(false);
    }
  }

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage(null);
    setFieldErrors({});

    setSaving(true);
    try {
      const result = await updateRestaurantSettingsAction({
        name,
        slug,
        description,
        google_review_url: googleReviewUrl,
        default_language: defaultLanguage,
      });

      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setStatusMessage({ tone: "error", text: result.message });
        return;
      }

      setSlug(normalizeSlug(slug));
      setStatusMessage({ tone: "success", text: result.message });
      router.refresh();
    } catch {
      setStatusMessage({
        tone: "error",
        text: "Failed to save settings. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {statusMessage && (
        <StatusBanner tone={statusMessage.tone}>
          {statusMessage.text}
        </StatusBanner>
      )}

      {/* Logo Card */}
      <Card>
        <CardHeader>
          <CardTitle>Restaurant Logo</CardTitle>
          <CardDescription>
            Displayed at the top of your customer QR menu page and on printed QR
            cards. Max 5 MB (PNG, JPG, WebP, AVIF).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-5">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={`${name} logo`}
                className="h-20 w-20 rounded-2xl object-cover border border-border-strong bg-canvas"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-dashed border-border-strong bg-canvas text-xs font-medium text-ink-subtle">
                No Logo
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted transition-colors">
                <ImagePlus className="h-4 w-4 text-brand" />
                <span>{uploadingLogo ? "Uploading..." : "Upload Logo"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploadingLogo}
                  onChange={handleLogoChange}
                  className="sr-only"
                />
              </label>

              {logoUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={uploadingLogo}
                  onClick={handleRemoveLogo}
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                  Remove
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile & Google Review Link Form */}
      <Card>
        <CardHeader>
          <CardTitle>Profile & Google Review Link</CardTitle>
          <CardDescription>
            Keep your public restaurant info and Google Business Profile link
            accurate. All customers receive equal access to this review link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Restaurant Name"
                required
                value={name}
                error={fieldErrors.name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Apnaa Thhikaanaa"
              />

              <Input
                label="Public URL Slug"
                required
                value={slug}
                error={fieldErrors.slug}
                hint={`Customer QR path: /r/${slug || "your-slug"}`}
                onChange={(e) => setSlug(normalizeSlug(e.target.value))}
                placeholder="apnaa-thhikaanaa"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="restaurant_description"
                className="block text-sm font-medium text-ink"
              >
                Short Description / Cuisine
              </label>
              <textarea
                id="restaurant_description"
                rows={2}
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Pure Veg South Indian, Mumbai Pav Bhaji & Indo-Chinese • SV Road"
                className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
              {fieldErrors.description && (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Input
                label="Google Business Profile Review URL"
                type="url"
                required
                value={googleReviewUrl}
                error={fieldErrors.google_review_url}
                onChange={(e) => setGoogleReviewUrl(e.target.value)}
                placeholder="https://g.page/r/YOUR_CODE/review"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  {urlCheck.valid ? (
                    urlCheck.linkKind === "direct_review" ? (
                      <Badge variant="success">
                        Direct Google Write-Review Link Verified
                      </Badge>
                    ) : (
                      <Badge variant="warning">
                        Google Maps Link Accepted (Tip: g.page/r/.../review opens
                        the review box directly)
                      </Badge>
                    )
                  ) : (
                    <span className="text-ink-muted">
                      Tip: In Google Business Profile, click &ldquo;Ask for
                      reviews&rdquo; and paste your g.page/r/.../review URL.
                    </span>
                  )}
                </div>

                {urlCheck.valid && (
                  <a
                    href={urlCheck.normalizedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                  >
                    Test link in new tab
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="settings_default_language"
                className="block text-sm font-medium text-ink"
              >
                Default Review Language
              </label>
              <select
                id="settings_default_language"
                value={defaultLanguage}
                onChange={(e) =>
                  setDefaultLanguage(e.target.value as ReviewLanguage)
                }
                className="min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              >
                {REVIEW_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {LANGUAGE_LABELS[lang]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" size="lg" loading={saving}>
                Save Restaurant Settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Reversible Outlet Pause Control */}
      <Card className={publicEnabled ? "border-border-subtle" : "border-amber-300 bg-amber-50/30"}>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Public QR Availability</CardTitle>
              <CardDescription>
                Temporarily pause or resume <code>/r/{slug}</code> without
                deleting menu data or breaking printed standee links.
              </CardDescription>
            </div>
            <Badge variant={publicEnabled ? "success" : "warning"}>
              {publicEnabled ? "Live for Diners" : "Paused"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-muted">
            {publicEnabled
              ? "Dishes, direct Google review handoffs, and analytics events are currently enabled."
              : "Diners scanning this QR currently see a paused notice. No public review events or menu queries are allowed."}
          </p>
          <Button
            type="button"
            variant={publicEnabled ? "outline" : "primary"}
            size="md"
            loading={togglingPause}
            onClick={handleTogglePublicEnabled}
          >
            {publicEnabled ? "Pause Public QR Page" : "Resume Public QR Page"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
