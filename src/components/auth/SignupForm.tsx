"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { normalizeSlug } from "@/lib/utils/slug";
import { restaurantProfileSchema } from "@/lib/validators/restaurant";
import { LANGUAGE_LABELS, REVIEW_LANGUAGES, type ReviewLanguage } from "@/types/domain";
import { Button, Input, StatusBanner } from "@/components/ui";

export function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");
  const [defaultLanguage, setDefaultLanguage] =
    useState<ReviewLanguage>("english");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  function handleNameChange(value: string) {
    setRestaurantName(value);
    if (!slugEdited) {
      setSlug(normalizeSlug(value));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    const parsed = restaurantProfileSchema.safeParse({
      name: restaurantName,
      slug,
      google_review_url: googleReviewUrl,
      default_language: defaultLanguage,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your restaurant details.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError(
        "Supabase environment variables are not configured yet. Add them to .env.local first.",
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            restaurant_name: parsed.data.name,
            restaurant_slug: parsed.data.slug,
            google_review_url: parsed.data.google_review_url,
            default_language: parsed.data.default_language,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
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
          setError(
            rpcError.message.includes("duplicate")
              ? "That restaurant slug is already taken. Try a slightly different slug."
              : rpcError.message,
          );
          return;
        }

        router.push("/dashboard");
        router.refresh();
        return;
      }

      setVerificationSent(true);
    } catch {
      setError("Unexpected error during signup. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (verificationSent) {
    return (
      <div className="space-y-4">
        <StatusBanner tone="success" title="Check your email to confirm your account">
          We sent a verification link to <strong>{email}</strong>. Once you
          click it, your restaurant <strong>{restaurantName}</strong> will be
          created automatically and you&apos;ll land in your dashboard.
        </StatusBanner>
        <Link
          href="/login"
          className="block text-center text-sm font-semibold text-brand hover:underline"
        >
          Go to Sign In →
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <StatusBanner tone="error">{error}</StatusBanner>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Owner Email"
          type="email"
          required
          autoComplete="email"
          placeholder="owner@restaurant.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="At least 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      <Input
        label="Restaurant Name"
        required
        placeholder="Apnaa Thhikaanaa"
        value={restaurantName}
        onChange={(e) => handleNameChange(e.target.value)}
      />

      <Input
        label="Unique QR URL Slug"
        required
        placeholder="apnaa-thhikaanaa"
        hint={`Customers will visit: /r/${slug || "your-restaurant"}`}
        value={slug}
        onChange={(e) => {
          setSlugEdited(true);
          setSlug(normalizeSlug(e.target.value));
        }}
      />

      <Input
        label="Google Business Profile Review URL"
        type="url"
        required
        placeholder="https://g.page/r/YOUR_CODE/review"
        hint="Supports g.page/r/.../review, search.google.com/local/writereview?placeid=..., or Google Maps URLs"
        value={googleReviewUrl}
        onChange={(e) => setGoogleReviewUrl(e.target.value)}
      />

      <div className="space-y-1.5">
        <label
          htmlFor="default_language"
          className="block text-sm font-medium text-ink"
        >
          Default Review Language
        </label>
        <select
          id="default_language"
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
        Create Restaurant Account
      </Button>

      <p className="text-center text-sm text-ink-muted">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Sign in instead
        </Link>
      </p>
    </form>
  );
}
