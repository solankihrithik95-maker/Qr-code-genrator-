import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { CompleteRestaurantSetup } from "@/components/auth/CompleteRestaurantSetup";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { SuspendedNotice } from "@/components/auth/SuspendedNotice";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RestaurantSettingsForm } from "@/components/dashboard/RestaurantSettingsForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

async function SettingsContent() {
  const context = await getAuthenticatedAdminContext();

  if (context.status === "unconfigured") {
    return (
      <div className="min-h-screen px-4 py-12">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (context.status === "unauthenticated") {
    redirect("/login?next=/dashboard/settings");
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
              Create your restaurant before editing settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CompleteRestaurantSetup />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <DashboardShell
      restaurant={context.restaurant}
      userEmail={context.user.email}
      role={context.profile.role}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Restaurant Settings
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Configure your public restaurant branding, unique QR slug, default
            review language, and Google Business Profile link.
          </p>
        </div>

        <RestaurantSettingsForm restaurant={context.restaurant} />
      </div>
    </DashboardShell>
  );
}

export default function DashboardSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
