import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getServerEnvStatus } from "@/lib/env";
import { getPublicRestaurantBySlug } from "@/lib/queries/public-restaurant";
import { normalizeQrSource } from "@/types/domain";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { CustomerReviewFlow } from "@/components/customer/CustomerReviewFlow";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicRestaurantBySlug(slug);

  if (result.paused) {
    return {
      title: "QR Page Paused",
      description: "This restaurant QR page is temporarily paused.",
    };
  }

  if (!result.data) {
    return {
      title: "Share Your Dining Review",
      description: "Scan the restaurant QR code to share an honest Google review.",
    };
  }

  return {
    title: `${result.data.restaurant.name} — Menu & Honest Review`,
    description:
      result.data.restaurant.description ||
      `Browse dishes at ${result.data.restaurant.name} or share your honest Google review.`,
  };
}

async function RestaurantQrContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string | string[] }>;
}) {
  await connection();
  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const rawSrc = Array.isArray(resolvedSearch.src)
    ? resolvedSearch.src[0]
    : resolvedSearch.src;
  const qrSource = normalizeQrSource(rawSrc);

  const result = await getPublicRestaurantBySlug(slug);

  if (!result.configured) {
    return (
      <div className="min-h-screen px-4 py-12">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (result.paused) {
    return (
      <div className="min-h-screen bg-canvas px-4 py-16 flex items-center justify-center">
        <Card className="w-full max-w-md border-border-strong">
          <CardHeader>
            <CardTitle>QR Page Temporarily Paused</CardTitle>
            <CardDescription>
              The restaurant has temporarily paused this QR menu and review page.
              No action is needed from you.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-ink-muted">
            Restaurant owner? Sign in to your dashboard Settings to resume
            without changing your printed QR link.
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!result.data) {
    notFound();
  }

  const { publicGeminiEnabled } = getServerEnvStatus();

  return (
    <CustomerReviewFlow
      data={result.data}
      initialSeed={result.initialSeed ?? 0}
      qrSource={qrSource}
      publicAiEnabled={publicGeminiEnabled}
    />
  );
}

export default function RestaurantQrPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas">
          <div className="border-b border-border-subtle bg-surface px-4 py-4">
            <div className="mx-auto flex max-w-2xl items-center gap-3.5">
              <div className="h-14 w-14 animate-pulse rounded-2xl bg-surface-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-44 animate-pulse rounded bg-surface-muted" />
                <div className="h-3.5 w-64 animate-pulse rounded bg-surface-muted" />
              </div>
            </div>
          </div>
          <div className="mx-auto max-w-2xl px-4 py-6 grid gap-3 sm:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-20 animate-pulse rounded-2xl bg-surface-muted"
              />
            ))}
          </div>
        </div>
      }
    >
      <RestaurantQrContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
