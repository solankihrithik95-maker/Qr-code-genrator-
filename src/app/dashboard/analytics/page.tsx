import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { aggregateRestaurantAnalytics } from "@/lib/analytics/aggregate";
import type { QrEvent, ReviewDraft, ReviewSession } from "@/types/domain";
import { CompleteRestaurantSetup } from "@/components/auth/CompleteRestaurantSetup";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { AnalyticsOverview } from "@/components/dashboard/AnalyticsOverview";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

async function AnalyticsPageContent() {
  const context = await getAuthenticatedAdminContext();

  if (context.status === "unconfigured") {
    return (
      <div className="min-h-screen px-4 py-12">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (context.status === "unauthenticated") {
    redirect("/login?next=/dashboard/analytics");
  }

  if (context.status === "needs_restaurant") {
    return (
      <div className="min-h-screen px-4 py-12">
        <Card className="mx-auto max-w-xl">
          <CardHeader>
            <CardTitle>Complete Your Restaurant Profile</CardTitle>
            <CardDescription>
              Create your restaurant before viewing analytics.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CompleteRestaurantSetup />
          </CardContent>
        </Card>
      </div>
    );
  }

  const supabase = await createServerSupabaseClient();
  let events: Array<Pick<QrEvent, "event_type" | "created_at">> = [];
  let sessions: Array<
    Pick<ReviewSession, "id" | "selected_items" | "language" | "created_at">
  > = [];
  let drafts: Array<
    Pick<ReviewDraft, "style" | "generation_source" | "created_at">
  > = [];

  if (supabase) {
    const [eventsRes, sessionsRes, draftsRes] = await Promise.all([
      supabase
        .from("qr_events")
        .select("event_type, created_at")
        .eq("restaurant_id", context.restaurant.id)
        .order("created_at", { ascending: false })
        .limit(5000),
      supabase
        .from("review_sessions")
        .select("id, selected_items, language, created_at")
        .eq("restaurant_id", context.restaurant.id)
        .order("created_at", { ascending: false })
        .limit(2000),
      supabase
        .from("review_drafts")
        .select("style, generation_source, created_at")
        .eq("restaurant_id", context.restaurant.id)
        .order("created_at", { ascending: false })
        .limit(2000),
    ]);

    events = (eventsRes.data ?? []) as typeof events;
    sessions = (sessionsRes.data ?? []) as typeof sessions;
    drafts = (draftsRes.data ?? []) as typeof drafts;
  }

  const aggregated = aggregateRestaurantAnalytics({
    events,
    sessions,
    drafts,
  });

  return (
    <DashboardShell
      restaurant={context.restaurant}
      userEmail={context.user.email}
      role={context.profile.role}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Monitor QR scans, customer sessions, generated drafts, language
            preferences, and popular dishes for{" "}
            <strong>{context.restaurant.name}</strong>.
          </p>
        </div>

        <AnalyticsOverview data={aggregated} />
      </div>
    </DashboardShell>
  );
}

export default function DashboardAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      }
    >
      <AnalyticsPageContent />
    </Suspense>
  );
}
