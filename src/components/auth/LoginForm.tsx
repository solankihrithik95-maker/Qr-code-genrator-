"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sanitizeNextPath } from "@/lib/security/redirect";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Button, Input, StatusBanner } from "@/components/ui";

export function LoginForm({
  initialError,
  nextPath = "/dashboard",
}: {
  initialError?: string;
  nextPath?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError(
        "Supabase environment variables are not configured yet. Add them to .env.local first.",
      );
      return;
    }

    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      const target = sanitizeNextPath(nextPath);
      router.push(target);
      router.refresh();
    } catch {
      setError("Unexpected error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <StatusBanner tone="error">{error}</StatusBanner>}

      <Input
        label="Work Email"
        type="email"
        required
        autoComplete="email"
        placeholder="owner@apnaathhikaanaa.in"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <Input
        label="Password"
        type="password"
        required
        autoComplete="current-password"
        placeholder="••••••••"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <Button type="submit" fullWidth size="lg" loading={loading}>
        Sign In to Dashboard
      </Button>

      <p className="text-center text-sm text-ink-muted">
        New restaurant?{" "}
        <Link href="/signup" className="font-semibold text-brand hover:underline">
          Create your restaurant QR account
        </Link>
      </p>
    </form>
  );
}
