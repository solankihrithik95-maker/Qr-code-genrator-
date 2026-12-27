import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPublicAppUrl, getServerEnvStatus } from "@/lib/env";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { CompleteRestaurantSetup } from "@/components/auth/CompleteRestaurantSetup";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { SuspendedNotice } from "@/components/auth/SuspendedNotice";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import {
  GbpStudio,
  type SavedReplyDraftItem,
  type ScheduledGbpPostItem,
} from "@/components/dashboard/GbpStudio";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";

async function GbpPageContent() {
  const context = await getAuthenticatedAdminContext();

  if (context.status === "unconfigured") {
    return (
      <div className="min-h-screen px-4 py-12">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (context.status === "unauthenticated") {
    redirect("/login?next=/dashboard/gbp");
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
              Create your restaurant before opening the GBP Auto-Reply &amp;
              Post Studio.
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
  const appOrigin =
    configuredBaseUrl.includes("localhost") &&
    host &&
    !host.includes("localhost")
      ? `${proto}://${host}`
      : configuredBaseUrl;

  const supabase = await createServerSupabaseClient();
  let dishNames: string[] = [];
  let initialReplies: SavedReplyDraftItem[] = [];
  let initialPosts: ScheduledGbpPostItem[] = [];
  let schemaReady = false;

  if (supabase) {
    const [itemsRes, repliesRes, postsRes] = await Promise.all([
      supabase
        .from("menu_items")
        .select("name")
        .eq("restaurant_id", context.restaurant.id)
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .limit(12),
      supabase
        .from("gbp_reply_drafts" as never)
        .select("id, customer_review, rating, tone, language, reply_text, created_at")
        .eq("restaurant_id", context.restaurant.id)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("gbp_scheduled_posts" as never)
        .select("id, topic_type, headline, summary, photo_idea, cta_type, language, scheduled_for, status, created_at")
        .eq("restaurant_id", context.restaurant.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    dishNames = (itemsRes.data ?? []).map((i) => i.name);

    if (!repliesRes.error && !postsRes.error) {
      schemaReady = true;
      initialReplies = (repliesRes.data ?? []) as SavedReplyDraftItem[];
      initialPosts = (postsRes.data ?? []) as ScheduledGbpPostItem[];
    }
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
            GBP Reply &amp; Post Planner
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Draft polite Google review replies and manual Google Business Profile
            post checklists, plus view the requirements for future Google API
            approval.
          </p>
        </div>

        <GbpStudio
          restaurant={context.restaurant}
          dishNames={dishNames}
          initialReplies={initialReplies}
          initialPosts={initialPosts}
          schemaReady={schemaReady}
          ownerAiEnabled={getServerEnvStatus().ownerGbpGeminiEnabled}
          appOrigin={appOrigin}
        />
      </div>
    </DashboardShell>
  );
}

export default function DashboardGbpPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      }
    >
      <GbpPageContent />
    </Suspense>
  );
}
