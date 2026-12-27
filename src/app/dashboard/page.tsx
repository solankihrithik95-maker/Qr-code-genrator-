import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  Circle,
  ExternalLink,
  QrCode,
  Settings,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { validateGoogleReviewUrl } from "@/lib/validators/google-url";
import { LANGUAGE_LABELS } from "@/types/domain";
import { CompleteRestaurantSetup } from "@/components/auth/CompleteRestaurantSetup";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { SuspendedNotice } from "@/components/auth/SuspendedNotice";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";

async function DashboardOverviewContent() {
  const context = await getAuthenticatedAdminContext();

  if (context.status === "unconfigured") {
    return (
      <div className="min-h-screen px-4 py-12">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (context.status === "unauthenticated") {
    redirect("/login");
  }

  if (context.status === "suspended") {
    return <SuspendedNotice />;
  }

  if (context.status === "needs_restaurant") {
    return (
      <div className="min-h-screen px-4 py-12">
        <Card className="mx-auto w-full max-w-xl">
          <CardHeader>
            <CardTitle>Complete Your Restaurant Profile</CardTitle>
            <CardDescription>
              Signed in as <strong>{context.user.email}</strong>. Create your
              restaurant record to unlock your dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CompleteRestaurantSetup />
          </CardContent>
        </Card>
      </div>
    );
  }

  const { user, profile, restaurant } = context;
  const supabase = await createServerSupabaseClient();

  let categoriesCount = 0;
  let activeItemsCount = 0;
  let qrScansCount = 0;
  let draftsCount = 0;

  if (supabase) {
    const [categoriesRes, activeItemsRes, qrScansRes, draftsRes] =
      await Promise.all([
        supabase
          .from("menu_categories")
          .select("id", { count: "exact", head: true })
          .eq("restaurant_id", restaurant.id),
        supabase
          .from("menu_items")
          .select("id", { count: "exact", head: true })
          .eq("restaurant_id", restaurant.id)
          .eq("is_active", true),
        supabase
          .from("qr_events")
          .select("id", { count: "exact", head: true })
          .eq("restaurant_id", restaurant.id)
          .eq("event_type", "qr_scan"),
        supabase
          .from("review_drafts")
          .select("id", { count: "exact", head: true })
          .eq("restaurant_id", restaurant.id),
      ]);

    categoriesCount = categoriesRes.count ?? 0;
    activeItemsCount = activeItemsRes.count ?? 0;
    qrScansCount = qrScansRes.count ?? 0;
    draftsCount = draftsRes.count ?? 0;
  }

  const googleUrlCheck = validateGoogleReviewUrl(restaurant.google_review_url);

  const checklist = [
    {
      label: "Restaurant profile & unique slug configured",
      done: Boolean(restaurant.name && restaurant.slug),
      href: "/dashboard/settings",
    },
    {
      label: "Direct Google Business Profile review link verified",
      done: googleUrlCheck.valid && googleUrlCheck.linkKind === "direct_review",
      href: "/dashboard/settings",
      hint:
        googleUrlCheck.valid && googleUrlCheck.linkKind !== "direct_review"
          ? "Currently using Maps link—switch to g.page/r/.../review in Settings for a direct review box."
          : undefined,
    },
    {
      label: "Restaurant logo uploaded",
      done: Boolean(restaurant.logo_url),
      href: "/dashboard/settings",
    },
    {
      label: "Menu categories & active dishes added",
      done: activeItemsCount > 0,
      href: "/dashboard/menu",
      hint:
        activeItemsCount === 0
          ? "Add categories and dishes customers can tap before generating a review."
          : undefined,
    },
  ];

  const stats = [
    {
      label: "QR Scans",
      value: qrScansCount,
      icon: QrCode,
      note: "Recorded visits via QR",
    },
    {
      label: "Review Drafts",
      value: draftsCount,
      icon: Sparkles,
      note: "Generated for diners",
    },
    {
      label: "Active Dishes",
      value: activeItemsCount,
      icon: UtensilsCrossed,
      note: `Across ${categoriesCount} categories`,
    },
    {
      label: "Default Language",
      value: LANGUAGE_LABELS[restaurant.default_language],
      icon: Settings,
      note: "Customer default",
    },
  ];

  return (
    <DashboardShell
      restaurant={restaurant}
      userEmail={user.email}
      role={profile.role}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="success">Multi-Tenant Workspace Active</Badge>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              {restaurant.name}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {restaurant.description ||
                "Manage your restaurant branding, menu, QR codes, and review assistant."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dashboard/analytics"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <BarChart3 className="h-4 w-4" />
              Analytics
            </Link>
            <Link
              href="/dashboard/qr"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <QrCode className="h-4 w-4" />
              QR Code Studio
            </Link>
            <Link
              href="/dashboard/menu"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <UtensilsCrossed className="h-4 w-4" />
              Manage Menu
            </Link>
            <Link
              href="/dashboard/settings"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <Settings className="h-4 w-4" />
              Edit Settings
            </Link>
          </div>
        </div>

        {/* Real KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                      {stat.label}
                    </p>
                    <Icon className="h-4 w-4 text-brand" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-ink">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-ink-subtle">{stat.note}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Setup Checklist */}
          <Card>
            <CardHeader>
              <CardTitle>Launch Readiness</CardTitle>
              <CardDescription>
                Complete these steps before printing table QR standees.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {checklist.map((item) => (
                <div
                  key={item.label}
                  className="flex items-start gap-3 rounded-xl bg-canvas p-3.5"
                >
                  {item.done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />
                  )}
                  <div className="flex-1 text-sm">
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="font-medium text-ink hover:text-brand transition-colors"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <span className="font-medium text-ink">{item.label}</span>
                    )}
                    {item.hint && (
                      <p className="mt-0.5 text-xs text-ink-muted">{item.hint}</p>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Public Endpoints & Google Link Card */}
          <Card>
            <CardHeader>
              <CardTitle>Configured Endpoints</CardTitle>
              <CardDescription>
                Each restaurant receives its own QR URL and verified Google
                review destination.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="rounded-xl bg-canvas p-4">
                <p className="text-xs font-medium text-ink-muted">
                  Customer QR Landing Route
                </p>
                <p className="mt-1 font-mono font-semibold text-ink">
                  /r/{restaurant.slug}
                </p>
                <Link
                  href={`/r/${restaurant.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  Preview customer page
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="rounded-xl bg-canvas p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-ink-muted">
                    Google Review URL
                  </p>
                  {googleUrlCheck.valid && (
                    <Badge
                      variant={
                        googleUrlCheck.linkKind === "direct_review"
                          ? "success"
                          : "warning"
                      }
                    >
                      {googleUrlCheck.linkKind === "direct_review"
                        ? "Direct Review"
                        : "Maps Link"}
                    </Badge>
                  )}
                </div>
                <p className="mt-1 truncate font-mono text-xs text-ink">
                  {restaurant.google_review_url}
                </p>
                {googleUrlCheck.valid && (
                  <a
                    href={googleUrlCheck.normalizedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    Open Google Review link
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      }
    >
      <DashboardOverviewContent />
    </Suspense>
  );
}
