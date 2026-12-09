"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { normalizeSlug } from "@/lib/utils/slug";
import { restaurantProfileSchema } from "@/lib/validators/restaurant";
import { LANGUAGE_LABELS, REVIEW_LANGUAGES, type ReviewLanguage } from "@/types/domain";
import { Button, Input, StatusBanner } from "@/components/ui";

export function CompleteRestaurantSetup() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");
  const [defaultLanguage, setDefaultLanguage] =
    useState<ReviewLanguage>("english");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = restaurantProfileSchema.safeParse({
      name,
      slug,
      google_review_url: googleReviewUrl,
      default_language: defaultLanguage,
      description,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check restaurant details.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setLoading(true);
    try {
      const { error: rpcError } = await supabase.rpc(
        "create_restaurant_for_current_user",
        {
          p_name: parsed.data.name,
          p_slug: parsed.data.slug,
          p_google_review_url: parsed.data.google_review_url,
          p_default_language: parsed.data.default_language,
          p_description: parsed.data.description,
        },
      );

      if (rpcError) {
        setError(rpcError.message);
        return;
      }

      router.refresh();
    } catch {
      setError("Unable to create restaurant profile. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <StatusBanner tone="error">{error}</StatusBanner>}

      <Input
        label="Restaurant Name"
        required
        placeholder="Apnaa Thhikaanaa"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (!slugEdited) setSlug(normalizeSlug(e.target.value));
        }}
      />

      <Input
        label="QR URL Slug"
        required
        placeholder="apnaa-thhikaanaa"
        hint={`Public URL: /r/${slug || "your-restaurant"}`}
        value={slug}
        onChange={(e) => {
          setSlugEdited(true);
          setSlug(normalizeSlug(e.target.value));
        }}
      />

      <Input
        label="Short Tagline / Cuisine"
        placeholder="Pure Veg South Indian, Pav Bhaji & Indo-Chinese"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <Input
        label="Google Review URL"
        type="url"
        required
        placeholder="https://g.page/r/YOUR_CODE/review"
        value={googleReviewUrl}
        onChange={(e) => setGoogleReviewUrl(e.target.value)}
      />

      <div className="space-y-1.5">
        <label
          htmlFor="setup_default_language"
          className="block text-sm font-medium text-ink"
        >
          Default Review Language
        </label>
        <select
          id="setup_default_language"
          value={defaultLanguage}
          onChange={(e) => setDefaultLanguage(e.target.value as ReviewLanguage)}
          className="min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
        >
          {REVIEW_LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {LANGUAGE_LABELS[lang]}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" fullWidth size="lg" loading={loading}>
        Save & Open Dashboard
      </Button>
    </form>
  );
}
