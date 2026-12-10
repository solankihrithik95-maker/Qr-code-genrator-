"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Settings,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { AdminRole, Restaurant } from "@/types/domain";
import { cn } from "@/lib/utils/cn";
import { Badge, Button } from "@/components/ui";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ACTIVE_NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Menu Management", href: "/dashboard/menu", icon: UtensilsCrossed },
  { label: "QR Code Studio", href: "/dashboard/qr", icon: QrCode },
  { label: "Restaurant Settings", href: "/dashboard/settings", icon: Settings },
];

const UPCOMING_MODULES = [
  { label: "Analytics", phase: "Phase 9", icon: BarChart3 },
];

export function buildLogoStoragePath(restaurantId: string, extension: string): string {
  const safeExt = extension.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
  return `${restaurantId}/logo-${Date.now()}.${safeExt}`;
}

export function DashboardShell({
  restaurant,
  userEmail,
  role,
  children,
}: {
  restaurant: Restaurant;
  userEmail?: string;
  role: AdminRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = restaurant.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-canvas p-3">
          {restaurant.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={restaurant.logo_url}
              alt={`${restaurant.name} logo`}
              className="h-11 w-11 shrink-0 rounded-xl object-cover border border-border-subtle bg-surface"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white">
              {initials || "QR"}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">
              {restaurant.name}
            </p>
            <p className="truncate font-mono text-[11px] text-ink-muted">
              /r/{restaurant.slug}
            </p>
          </div>
        </div>

        <nav className="space-y-1" aria-label="Dashboard navigation">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Workspace
          </p>
          {ACTIVE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand text-white shadow-xs"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <Link
            href={`/r/${restaurant.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
          >
            <span className="flex items-center gap-3">
              <QrCode className="h-4 w-4 shrink-0 text-brand" />
              <span>Preview Customer Page</span>
            </span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </nav>

        <div className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Coming Next
          </p>
          {UPCOMING_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.label}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-ink-subtle"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{mod.label}</span>
                </span>
                <Badge variant="neutral" className="text-[10px]">
                  {mod.phase}
                </Badge>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 border-t border-border-subtle pt-4">
        <div className="px-2">
          <p className="truncate text-xs font-medium text-ink">
            {userEmail ?? "Restaurant Admin"}
          </p>
          <p className="text-[11px] capitalize text-ink-muted">{role} account</p>
        </div>

        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" size="sm" fullWidth>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block lg:w-72 lg:shrink-0 lg:border-r lg:border-border-subtle lg:bg-surface">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-border-subtle bg-surface px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
            <QrCode className="h-4 w-4" />
          </div>
          <span className="truncate text-sm font-bold text-ink">
            {restaurant.name}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-strong bg-surface text-ink"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print border-b border-border-subtle bg-surface lg:hidden">
          {sidebarContent}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
