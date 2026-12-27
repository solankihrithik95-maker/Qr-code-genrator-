import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPublicAppUrl } from "@/lib/env";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { buildRestaurantQrUrl, generateQrDataUrl } from "@/lib/qr/generate-qr";
import { CompleteRestaurantSetup } from "@/components/auth/CompleteRestaurantSetup";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { SuspendedNotice } from "@/components/auth/SuspendedNotice";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { QrStudio } from "@/components/dashboard/QrStudio";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

async function QrPageContent() {
  const context = await getAuthenticatedAdminContext();

  if (context.status === "unconfigured") {
    return (
      <div className="min-h-screen px-4 py-12">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (context.status === "unauthenticated") {
    redirect("/login?next=/dashboard/qr");
  }

  if (context.status === "suspended") {
    return <SuspendedNotice />;
  }

  if (context.status === "needs_restaurant") {
    return (
      <div className="min-h-screen px-4 py-12">
        <Card className="mx-auto max-w-xl">
          <CardHeader>
            <CardTitle>Complete Your Restaurant Profile</CardTitle>
            <CardDescription>
              Create your restaurant before generating your QR code.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CompleteRestaurantSetup />
          </CardContent>
        </Card>
      </div>
    );
  }

  const configuredBaseUrl = getPublicAppUrl();
  const reqHeaders = await headers();
  const host = reqHeaders.get("x-forwarded-host") ?? reqHeaders.get("host");
  const proto =
    reqHeaders.get("x-forwarded-proto") ??
    (host?.includes("localhost") ? "http" : "https");
  const baseUrl =
    configuredBaseUrl.includes("localhost") &&
    host &&
    !host.includes("localhost")
      ? `${proto}://${host}`
      : configuredBaseUrl;

  const targetUrl = buildRestaurantQrUrl(baseUrl, context.restaurant.slug);
  const initialQrDataUrl = await generateQrDataUrl(targetUrl, 1024);

  return (
    <DashboardShell
      restaurant={context.restaurant}
      userEmail={context.user.email}
      role={context.profile.role}
    >
      <div className="space-y-6">
        <div className="no-print">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            QR Code Studio
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Download or print your restaurant-specific QR standee pointing to{" "}
            <code>/r/{context.restaurant.slug}</code>.
          </p>
        </div>

        <QrStudio
          restaurant={context.restaurant}
          initialBaseUrl={baseUrl}
          initialQrDataUrl={initialQrDataUrl}
        />
      </div>
    </DashboardShell>
  );
}

export default function DashboardQrPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      }
    >
      <QrPageContent />
    </Suspense>
  );
}
