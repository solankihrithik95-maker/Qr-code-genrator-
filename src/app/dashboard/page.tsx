import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, LogOut } from "lucide-react";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { CompleteRestaurantSetup } from "@/components/auth/CompleteRestaurantSetup";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";

async function DashboardSessionContent() {
  const context = await getAuthenticatedAdminContext();

  if (context.status === "unconfigured") {
    return <SupabaseSetupNotice />;
  }

  if (context.status === "unauthenticated") {
    redirect("/login");
  }

  if (context.status === "needs_restaurant") {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <CardTitle>Complete Your Restaurant Profile</CardTitle>
          <CardDescription>
            Signed in as <strong>{context.user.email}</strong>. Create your
            restaurant record to unlock your menu manager and QR code studio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CompleteRestaurantSetup />
        </CardContent>
      </Card>
    );
  }

  const { user, profile, restaurant } = context;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="success">Supabase Auth & RLS Connected</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
            {restaurant.name}
          </h1>
          <p className="text-sm text-ink-muted">
            Signed in as {user.email} ({profile.role})
          </p>
        </div>

        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" size="sm">
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            Tenant Isolation Active
          </CardTitle>
          <CardDescription>
            Your restaurant slug, Google Business Profile link, and database
            policies are wired. Full sidebar navigation, menu management, QR
            download, and analytics are coming in Phases 3–9.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-xs font-medium text-ink-muted">Unique URL Path</p>
            <p className="mt-1 font-mono font-semibold text-ink">
              /r/{restaurant.slug}
            </p>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-xs font-medium text-ink-muted">Default Language</p>
            <p className="mt-1 font-semibold capitalize text-ink">
              {restaurant.default_language}
            </p>
          </div>
          <div className="rounded-xl bg-canvas p-4 sm:col-span-2">
            <p className="text-xs font-medium text-ink-muted">
              Configured Google Review URL
            </p>
            <p className="mt-1 truncate font-mono text-xs text-ink">
              {restaurant.google_review_url}
            </p>
          </div>
        </CardContent>
      </Card>

      <Link
        href="/"
        className="inline-block text-sm font-medium text-brand hover:underline"
      >
        ← Return to home
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto h-64 max-w-4xl animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <DashboardSessionContent />
      </Suspense>
    </div>
  );
}
