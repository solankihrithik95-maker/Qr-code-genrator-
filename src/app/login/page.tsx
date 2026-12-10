import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AGENCY_NAME,
  BRAND_LOGO_PATH,
  PRODUCT_NAME,
} from "@/lib/brand";
import { getSupabasePublicConfig } from "@/lib/env";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { LoginForm } from "@/components/auth/LoginForm";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { configured } = getSupabasePublicConfig();
  if (!configured) {
    return <SupabaseSetupNotice />;
  }

  const context = await getAuthenticatedAdminContext();
  if (context.status === "ready" || context.status === "needs_restaurant") {
    redirect("/dashboard");
  }

  const resolvedParams = await searchParams;

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 h-14 w-14 overflow-hidden rounded-2xl border border-border-subtle bg-white p-1 shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_LOGO_PATH}
            alt={`${AGENCY_NAME} logo`}
            className="h-full w-full object-contain"
          />
        </div>
        <CardTitle className="text-2xl">{PRODUCT_NAME}</CardTitle>
        <CardDescription>
          Restaurant Admin Sign In • Powered by {AGENCY_NAME}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm
          initialError={resolvedParams.error}
          nextPath={resolvedParams.next}
        />
      </CardContent>
    </Card>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <Link
          href="/"
          className="text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          ← Back to {PRODUCT_NAME}
        </Link>
      </div>
      <Suspense
        fallback={
          <div className="mx-auto h-80 w-full max-w-md animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
