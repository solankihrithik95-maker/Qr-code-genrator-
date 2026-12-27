import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  aggregateRestaurantAnalytics,
  type MonthlySqlAnalyticsSummary,
} from "@/lib/analytics/aggregate";
import type {
  QrEvent,
  QrFlowMode,
  QrPlacementSource,
  ReviewDraft,
  ReviewSession,
} from "@/types/domain";
import { CompleteRestaurantSetup } from "@/components/auth/CompleteRestaurantSetup";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { SuspendedNotice } from "@/components/auth/SuspendedNotice";
import { AnalyticsOverview } from "@/components/dashboard/AnalyticsOverview";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

const EVENTS_QUERY_LIMIT = 5000;
const SESSIONS_QUERY_LIMIT = 2000;
const DRAFTS_QUERY_LIMIT = 2000;

interface RawMonthlySummaryRpc {
  windowStart: string;
  windowEnd: string;
  totalScans: number;
  totalCopied: number;
  totalGoogleClicks: number;
  directGoogleClicks: number;
  assistedGoogleClicks: number;
  legacyGoogleClicks: number;
  totalSessions: number;
  totalDrafts: number;
  sourceBreakdown: Array<{
    source: QrPlacementSource;
    scans: number;
    copied: number;
    direct_google_clicks: number;
    assisted_google_clicks: number;
    total_google_clicks: number;
  }>;
}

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
  let events: Array<
    Pick<QrEvent, "event_type" | "created_at"> & {
      source?: QrPlacementSource;
      flow_mode?: QrFlowMode | null;
    }
  > = [];
  let sessions: Array<
    Pick<ReviewSession, "id" | "selected_items" | "language" | "created_at">
  > = [];
  let drafts: Array<
    Pick<ReviewDraft, "style" | "generation_source" | "created_at">
  > = [];
  let monthSummary: MonthlySqlAnalyticsSummary | null = null;

  if (supabase) {
    const [eventsRes, sessionsRes, draftsRes, summaryRpcRes] =
      await Promise.all([
        supabase
          .from("qr_events")
          .select("event_type, source, flow_mode, created_at")
          .eq("restaurant_id", context.restaurant.id)
          .order("created_at", { ascending: false })
          .limit(EVENTS_QUERY_LIMIT),
        supabase
          .from("review_sessions")
          .select("id, selected_items, language, created_at")
          .eq("restaurant_id", context.restaurant.id)
          .order("created_at", { ascending: false })
          .limit(SESSIONS_QUERY_LIMIT),
        supabase
          .from("review_drafts")
          .select("style, generation_source, created_at")
          .eq("restaurant_id", context.restaurant.id)
          .order("created_at", { ascending: false })
          .limit(DRAFTS_QUERY_LIMIT),
        supabase.rpc("get_restaurant_analytics_summary", {}),
      ]);

    // Pre-007 schema fallback if source/flow_mode columns aren't added yet
    if (eventsRes.error?.code === "42703") {
      const legacyEvents = await supabase
        .from("qr_events")
        .select("event_type, created_at")
        .eq("restaurant_id", context.restaurant.id)
        .order("created_at", { ascending: false })
        .limit(EVENTS_QUERY_LIMIT);
      events = (legacyEvents.data ?? []) as typeof events;
    } else {
      events = (eventsRes.data ?? []) as typeof events;
    }

    sessions = (sessionsRes.data ?? []) as typeof sessions;
    drafts = (draftsRes.data ?? []) as typeof drafts;

    if (!summaryRpcRes.error && summaryRpcRes.data) {
      const raw = summaryRpcRes.data as unknown as RawMonthlySummaryRpc;
      monthSummary = {
        windowStart: raw.windowStart,
        windowEnd: raw.windowEnd,
        totalScans: raw.totalScans ?? 0,
        totalCopied: raw.totalCopied ?? 0,
        totalGoogleClicks: raw.totalGoogleClicks ?? 0,
        directGoogleClicks: raw.directGoogleClicks ?? 0,
        assistedGoogleClicks: raw.assistedGoogleClicks ?? 0,
        legacyGoogleClicks: raw.legacyGoogleClicks ?? 0,
        totalSessions: raw.totalSessions ?? 0,
        totalDrafts: raw.totalDrafts ?? 0,
        sourceBreakdown: Array.isArray(raw.sourceBreakdown)
          ? raw.sourceBreakdown.map((row) => ({
              source: row.source,
              scans: row.scans ?? 0,
              copied: row.copied ?? 0,
              directGoogleClicks: row.direct_google_clicks ?? 0,
              assistedGoogleClicks: row.assisted_google_clicks ?? 0,
              totalGoogleClicks: row.total_google_clicks ?? 0,
            }))
          : [],
      };
    }
  }

  const windowTruncated =
    events.length >= EVENTS_QUERY_LIMIT ||
    sessions.length >= SESSIONS_QUERY_LIMIT ||
    drafts.length >= DRAFTS_QUERY_LIMIT;

  const aggregated = aggregateRestaurantAnalytics({
    events,
    sessions,
    drafts,
    windowTruncated,
    monthSummary,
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
            Monitor QR page loads, placement comparisons (counter vs table vs
            receipt), and direct vs assisted clicks to Google for{" "}
            <strong>{context.restaurant.name}</strong>.
          </p>
        </div>

        <AnalyticsOverview
          restaurantName={context.restaurant.name}
          data={aggregated}
        />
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
