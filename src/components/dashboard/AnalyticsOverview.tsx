"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Languages,
  MapPin,
  QrCode,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import {
  PLACEMENT_LABELS,
  type AggregatedAnalytics,
} from "@/lib/analytics/aggregate";
import { copyTextToClipboard } from "@/lib/utils/clipboard";
import { LANGUAGE_LABELS, STYLE_LABELS } from "@/types/domain";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBanner,
} from "@/components/ui";

export function AnalyticsOverview({
  restaurantName = "your restaurant",
  data,
}: {
  restaurantName?: string;
  data: AggregatedAnalytics;
}) {
  const [copiedReport, setCopiedReport] = useState(false);

  const summarySource = data.monthSummary;
  const kpis = [
    {
      label: "QR Page Opens",
      value: summarySource ? summarySource.totalScans : data.totalScans,
      icon: QrCode,
    },
    {
      label: "Direct Google Clicks",
      value: summarySource
        ? summarySource.directGoogleClicks
        : data.directGoogleClicks,
      icon: ExternalLink,
    },
    {
      label: "Assisted Google Clicks",
      value: summarySource
        ? summarySource.assistedGoogleClicks
        : data.assistedGoogleClicks,
      icon: Sparkles,
    },
    {
      label: "Draft Copies",
      value: summarySource ? summarySource.totalCopied : data.totalCopied,
      icon: Copy,
    },
    {
      label: "Guided Sessions",
      value: summarySource ? summarySource.totalSessions : data.totalSessions,
      icon: Users,
    },
  ];

  const placementRows =
    summarySource && summarySource.sourceBreakdown.length > 0
      ? summarySource.sourceBreakdown
      : data.sourceBreakdown;

  const maxDishCount = data.topDishes[0]?.count ?? 1;

  function buildWhatsAppSummaryText(): string {
    const activeScans = summarySource
      ? summarySource.totalScans
      : data.totalScans;
    const activeDirect = summarySource
      ? summarySource.directGoogleClicks
      : data.directGoogleClicks;
    const activeAssisted = summarySource
      ? summarySource.assistedGoogleClicks
      : data.assistedGoogleClicks;
    const activeTotalClicks = summarySource
      ? summarySource.totalGoogleClicks
      : data.totalGoogleClicks;

    const lines = [
      `*${restaurantName} — Monthly QR Summary (Asia/Kolkata)*`,
      `• QR Page Opens: ${activeScans}`,
      `• Outbound Clicks to Google: ${activeTotalClicks} (Direct: ${activeDirect}, Guided: ${activeAssisted})`,
      "",
      "*By Placement:*",
      ...placementRows
        .filter((r) => r.scans > 0 || r.totalGoogleClicks > 0 || r.source !== "unknown")
        .map(
          (r) =>
            `• ${PLACEMENT_LABELS[r.source]}: ${r.scans} opens → ${r.totalGoogleClicks} Google clicks`,
        ),
      "",
      "_Note: Tracks in-app QR opens and clicks to Google only (browser dedup applied per tab/session; actual posted Google reviews are outside app tracking)._",
    ];

    return lines.join("\n");
  }

  async function handleCopyReport() {
    const ok = await copyTextToClipboard(buildWhatsAppSummaryText());
    if (ok) {
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 3000);
    }
  }

  return (
    <div className="space-y-6">
      <StatusBanner tone="info" title="Transparent Metrics & Limitations">
        Counts show{" "}
        {summarySource
          ? "exact current calendar month totals (Asia/Kolkata)"
          : "recorded events in app history"}
        . Outbound clicks count taps to open Google Reviews inside this app—they{" "}
        <strong>do not</strong> prove unique individuals or confirm whether a
        guest submitted a review on Google.
      </StatusBanner>

      {data.windowTruncated && !summarySource && (
        <StatusBanner tone="warning" title="Recent History Window Active">
          Totals above are computed over the most recent 5,000 events / 2,000
          sessions. Run migration <code>007_p1_placement_and_pause.sql</code> to
          enable unbounded SQL monthly aggregation.
        </StatusBanner>
      )}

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

      {/* Placement Attribution + Monthly Owner Summary */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-brand" />
              Placement Comparison (Counter vs Table vs Receipt)
            </CardTitle>
            <CardDescription>
              See which physical QR placement earns opens and Google handoffs.
              Legacy <code>/r/slug</code> visits without <code>?src=</code>{" "}
              appear under Legacy / Unattributed.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyReport}
          >
            {copiedReport ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" />
                Copied WhatsApp Summary
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Monthly WhatsApp Report
              </>
            )}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-ink-muted">
                  <th className="pb-2.5 pr-4 font-semibold">Placement</th>
                  <th className="pb-2.5 pr-4 font-semibold text-right">
                    QR Opens
                  </th>
                  <th className="pb-2.5 pr-4 font-semibold text-right">
                    Direct Google
                  </th>
                  <th className="pb-2.5 pr-4 font-semibold text-right">
                    Assisted Google
                  </th>
                  <th className="pb-2.5 font-semibold text-right">
                    Draft Copies
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {placementRows.map((row) => (
                  <tr key={row.source}>
                    <td className="py-3 pr-4 font-medium text-ink">
                      {PLACEMENT_LABELS[row.source]}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-ink">
                      {row.scans}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-ink">
                      {row.directGoogleClicks}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-ink">
                      {row.assistedGoogleClicks}
                    </td>
                    <td className="py-3 text-right font-mono text-ink">
                      {row.copied}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.legacyGoogleClicks > 0 && (
            <p className="mt-3 text-xs text-ink-subtle">
              Note: {data.legacyGoogleClicks} earlier Google link clicks were
              logged before direct vs assisted mode split was added.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Selected Dishes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UtensilsCrossed className="h-5 w-5 text-brand" />
              Most Selected Dishes
            </CardTitle>
            <CardDescription>
              Menu items customers tapped most often when building optional
              drafts (recent {data.totalSessions} sessions).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.topDishes.length === 0 ? (
              <EmptyState
                icon={<UtensilsCrossed className="h-5 w-5" />}
                title="No dish selections recorded yet"
                description="Once diners scan your QR code and tap dishes, popular items appear here."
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
              Language &amp; Draft Usage
            </CardTitle>
            <CardDescription>
              Customer language choices across guided review sessions.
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
                Draft Formats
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
            Latest dish selections and languages (raw diner notes are never
            stored here).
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
