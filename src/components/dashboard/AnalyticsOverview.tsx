import {
  Copy,
  ExternalLink,
  Languages,
  QrCode,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import type { AggregatedAnalytics } from "@/lib/analytics/aggregate";
import { LANGUAGE_LABELS, STYLE_LABELS } from "@/types/domain";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBanner,
} from "@/components/ui";

export function AnalyticsOverview({ data }: { data: AggregatedAnalytics }) {
  const kpis = [
    { label: "QR Scans", value: data.totalScans, icon: QrCode },
    { label: "Customer Sessions", value: data.totalSessions, icon: Users },
    { label: "Drafts Generated", value: data.totalDrafts, icon: Sparkles },
    { label: "Reviews Copied", value: data.totalCopied, icon: Copy },
    {
      label: "Google Link Opens",
      value: data.totalGoogleClicks,
      icon: ExternalLink,
    },
  ];

  const maxDishCount = data.topDishes[0]?.count ?? 1;

  return (
    <div className="space-y-6">
      <StatusBanner tone="info" title="Transparent Platform Metrics">
        These metrics count only real QR scans, draft sessions, clipboard copies,
        and outbound Google Review clicks inside this app. Whether a customer
        submits a review on Google is never tracked or gated.
      </StatusBanner>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {kpi.label}
                  </p>
                  <Icon className="h-4 w-4 text-brand" />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-ink">
                  {kpi.value}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Selected Dishes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UtensilsCrossed className="h-5 w-5 text-brand" />
              Most Selected Dishes
            </CardTitle>
            <CardDescription>
              Menu items customers tapped most often when drafting reviews.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.topDishes.length === 0 ? (
              <EmptyState
                icon={<UtensilsCrossed className="h-5 w-5" />}
                title="No dish selections recorded yet"
                description="Once diners scan your QR code and tap dishes, the most popular items appear here."
              />
            ) : (
              <div className="space-y-3">
                {data.topDishes.map((dish) => {
                  const widthPct = Math.max(
                    8,
                    Math.round((dish.count / maxDishCount) * 100),
                  );
                  return (
                    <div key={dish.name} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-ink">{dish.name}</span>
                        <span className="font-mono text-xs text-ink-muted">
                          {dish.count}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Language & Writing Style Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Languages className="h-5 w-5 text-brand" />
              Language & Style Breakdown
            </CardTitle>
            <CardDescription>
              Customer language and writing style choices across generated
              drafts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Languages
              </p>
              {data.languageBreakdown.map((entry) => (
                <div key={entry.language} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">
                      {LANGUAGE_LABELS[entry.language]}
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      {entry.count} ({entry.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-ink"
                      style={{ width: `${entry.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-border-subtle pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Writing Styles
              </p>
              <div className="grid grid-cols-3 gap-2">
                {data.styleBreakdown.map((entry) => (
                  <div
                    key={entry.style}
                    className="rounded-xl bg-canvas p-3 text-center"
                  >
                    <p className="text-xs font-medium text-ink-muted">
                      {STYLE_LABELS[entry.style].label}
                    </p>
                    <p className="mt-1 text-lg font-bold text-ink">
                      {entry.count}
                    </p>
                    <p className="text-[11px] text-ink-subtle">
                      {entry.percentage}%
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Anonymous Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Anonymous Sessions</CardTitle>
          <CardDescription>
            Latest dish selections and languages (no personal customer data is
            stored).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentActivity.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="No customer sessions yet"
              description="Share or scan your restaurant QR code to see real-time session activity here."
            />
          ) : (
            <div className="divide-y divide-border-subtle">
              {data.recentActivity.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral">
                      {LANGUAGE_LABELS[session.language]}
                    </Badge>
                    {session.dishNames.length > 0 ? (
                      session.dishNames.map((dish) => (
                        <Badge key={`${session.id}-${dish}`} variant="brand">
                          {dish}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-ink-muted">
                        Skipped dish selection
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-ink-subtle">
                    {new Date(session.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
