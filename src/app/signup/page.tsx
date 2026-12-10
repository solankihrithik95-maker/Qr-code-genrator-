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
import { SignupForm } from "@/components/auth/SignupForm";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";

async function SignupContent() {
  const { configured } = getSupabasePublicConfig();
  if (!configured) {
    return <SupabaseSetupNotice />;
  }

  const context = await getAuthenticatedAdminContext();
  if (context.status === "ready" || context.status === "needs_restaurant") {
    redirect("/dashboard");
  }

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 h-14 w-14 overflow-hidden rounded-2xl border border-border-subtle bg-white p-1 shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_LOGO_PATH}
            alt={`${AGENCY_NAME} logo`}
            className="h-full w-full object-contain"
          />
        </div>
        <CardTitle className="text-2xl">Onboard Your Restaurant</CardTitle>
        <CardDescription>
          Launch your custom QR menu link (<code>/r/your-restaurant</code>) on{" "}
          {PRODUCT_NAME} by {AGENCY_NAME}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SignupForm />
      </CardContent>
    </Card>
  );
}

export default function SignupPage() {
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
          <div className="mx-auto h-96 w-full max-w-xl animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <SignupContent />
      </Suspense>
    </div>
  );
}
