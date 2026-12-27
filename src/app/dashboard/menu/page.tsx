import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { MenuCategory, MenuItem } from "@/types/domain";
import { CompleteRestaurantSetup } from "@/components/auth/CompleteRestaurantSetup";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";
import { SuspendedNotice } from "@/components/auth/SuspendedNotice";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { MenuManager } from "@/components/dashboard/MenuManager";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

async function MenuPageContent() {
  const context = await getAuthenticatedAdminContext();

  if (context.status === "unconfigured") {
    return (
      <div className="min-h-screen px-4 py-12">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (context.status === "unauthenticated") {
    redirect("/login?next=/dashboard/menu");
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
              Create your restaurant before managing menu items.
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
  let categories: MenuCategory[] = [];
  let items: MenuItem[] = [];

  if (supabase) {
    const [categoriesRes, itemsRes] = await Promise.all([
      supabase
        .from("menu_categories")
        .select("*")
        .eq("restaurant_id", context.restaurant.id)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("menu_items")
        .select("*")
        .eq("restaurant_id", context.restaurant.id)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true }),
    ]);

    categories = (categoriesRes.data ?? []) as MenuCategory[];
    items = (itemsRes.data ?? []) as MenuItem[];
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
            Menu Management
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Add categories, upload food photos, and control which dishes diners
            see on <code>/r/{context.restaurant.slug}</code>.
          </p>
        </div>

        <MenuManager
          restaurantId={context.restaurant.id}
          initialCategories={categories}
          initialItems={items}
        />
      </div>
    </DashboardShell>
  );
}

export default function DashboardMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      }
    >
      <MenuPageContent />
    </Suspense>
  );
}
