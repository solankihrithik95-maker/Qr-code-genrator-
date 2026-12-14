import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPublicRestaurantBySlug } from "@/lib/queries/public-restaurant";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { CustomerReviewFlow } from "@/components/customer/CustomerReviewFlow";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicRestaurantBySlug(slug);

  if (!result.data) {
    return {
      title: "Share Your Dining Review",
      description: "Scan the restaurant QR code to share an honest Google review.",
    };
  }

  return {
    title: `${result.data.restaurant.name} — Share Your Review`,
    description:
      result.data.restaurant.description ||
      `Select the dishes you ordered at ${result.data.restaurant.name} and share your Google review.`,
  };
}

async function RestaurantQrContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const result = await getPublicRestaurantBySlug(slug);

  if (!result.configured) {
    return (
      <div className="min-h-screen px-4 py-12">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (!result.data) {
    notFound();
  }

  return (
    <CustomerReviewFlow
      data={result.data}
      initialSeed={result.initialSeed ?? 0}
    />
  );
}

export default function RestaurantQrPage({
  params,
}: {
  params: Promise<{ slug: string }>;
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
      <RestaurantQrContent params={params} />
    </Suspense>
  );
}
