import {
  QR_PLACEMENT_SOURCES,
  REVIEW_LANGUAGES,
  REVIEW_STYLES,
  type QrEvent,
  type QrPlacementSource,
  type ReviewDraft,
  type ReviewLanguage,
  type ReviewSession,
  type ReviewStyle,
} from "@/types/domain";

export interface PlacementMetricsRow {
  source: QrPlacementSource;
  scans: number;
  copied: number;
  directGoogleClicks: number;
  assistedGoogleClicks: number;
  totalGoogleClicks: number;
}

export interface MonthlySqlAnalyticsSummary {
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
  sourceBreakdown: PlacementMetricsRow[];
}

export interface AggregatedAnalytics {
  totalScans: number;
  totalSessions: number;
  totalDrafts: number;
  totalCopied: number;
  totalGoogleClicks: number;
  directGoogleClicks: number;
  assistedGoogleClicks: number;
  legacyGoogleClicks: number;
  sourceBreakdown: PlacementMetricsRow[];
  windowTruncated: boolean;
  monthSummary: MonthlySqlAnalyticsSummary | null;
  languageBreakdown: Array<{
    language: ReviewLanguage;
    count: number;
    percentage: number;
  }>;
  styleBreakdown: Array<{
    style: ReviewStyle;
    count: number;
    percentage: number;
  }>;
  topDishes: Array<{
    name: string;
    count: number;
  }>;
  recentActivity: Array<{
    id: string;
    language: ReviewLanguage;
    dishNames: string[];
    createdAt: string;
  }>;
}

export const PLACEMENT_LABELS: Record<QrPlacementSource, string> = {
  counter: "Billing Counter",
  table: "Table Tent / Standee",
  receipt: "Bill / Receipt",
  unknown: "Legacy / Unattributed",
};

export function aggregateRestaurantAnalytics({
  events,
  sessions,
  drafts,
  windowTruncated = false,
  monthSummary = null,
}: {
  events: Array<
    Pick<QrEvent, "event_type" | "created_at"> &
      Partial<Pick<QrEvent, "source" | "flow_mode">>
  >;
  sessions: Array<
    Pick<ReviewSession, "id" | "selected_items" | "language" | "created_at">
  >;
  drafts: Array<Pick<ReviewDraft, "style" | "generation_source" | "created_at">>;
  windowTruncated?: boolean;
  monthSummary?: MonthlySqlAnalyticsSummary | null;
}): AggregatedAnalytics {
  let totalScans = 0;
  let totalCopied = 0;
  let totalGoogleClicks = 0;
  let directGoogleClicks = 0;
  let assistedGoogleClicks = 0;
  let legacyGoogleClicks = 0;

  const placementMap = new Map<QrPlacementSource, PlacementMetricsRow>(
    QR_PLACEMENT_SOURCES.map((src) => [
      src,
      {
        source: src,
        scans: 0,
        copied: 0,
        directGoogleClicks: 0,
        assistedGoogleClicks: 0,
        totalGoogleClicks: 0,
      },
    ]),
  );

  for (const ev of events) {
    const src: QrPlacementSource =
      ev.source && placementMap.has(ev.source) ? ev.source : "unknown";
    const bucket = placementMap.get(src)!;

    if (ev.event_type === "qr_scan") {
      totalScans += 1;
      bucket.scans += 1;
    } else if (ev.event_type === "review_copied") {
      totalCopied += 1;
      bucket.copied += 1;
    } else if (ev.event_type === "google_link_opened") {
      totalGoogleClicks += 1;
      bucket.totalGoogleClicks += 1;
      if (ev.flow_mode === "direct") {
        directGoogleClicks += 1;
        bucket.directGoogleClicks += 1;
      } else if (ev.flow_mode === "assisted") {
        assistedGoogleClicks += 1;
        bucket.assistedGoogleClicks += 1;
      } else {
        legacyGoogleClicks += 1;
      }
    }
  }

  const sourceBreakdown = QR_PLACEMENT_SOURCES.map(
    (src) => placementMap.get(src)!,
  );

  const languageCounts = new Map<ReviewLanguage, number>(
    REVIEW_LANGUAGES.map((lang) => [lang, 0]),
  );
  const dishCounts = new Map<string, number>();

  for (const session of sessions) {
    if (languageCounts.has(session.language)) {
      languageCounts.set(
        session.language,
        (languageCounts.get(session.language) ?? 0) + 1,
      );
    }

    if (Array.isArray(session.selected_items)) {
      for (const item of session.selected_items) {
        if (item && typeof item.name === "string" && item.name.trim()) {
          const cleanName = item.name.trim();
          dishCounts.set(cleanName, (dishCounts.get(cleanName) ?? 0) + 1);
        }
      }
    }
  }

  const totalSessions = sessions.length;
  const languageBreakdown = REVIEW_LANGUAGES.map((language) => {
    const count = languageCounts.get(language) ?? 0;
    const percentage =
      totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0;
    return { language, count, percentage };
  });

  const styleCounts = new Map<ReviewStyle, number>(
    REVIEW_STYLES.map((s) => [s, 0]),
  );
  for (const draft of drafts) {
    if (styleCounts.has(draft.style)) {
      styleCounts.set(draft.style, (styleCounts.get(draft.style) ?? 0) + 1);
    }
  }

  const totalDrafts = drafts.length;
  const styleBreakdown = REVIEW_STYLES.map((style) => {
    const count = styleCounts.get(style) ?? 0;
    const percentage =
      totalDrafts > 0 ? Math.round((count / totalDrafts) * 100) : 0;
    return { style, count, percentage };
  });

  const topDishes = Array.from(dishCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 10);

  const recentActivity = [...sessions]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
    .slice(0, 8)
    .map((s) => ({
      id: s.id,
      language: s.language,
      dishNames: Array.isArray(s.selected_items)
        ? s.selected_items
            .map((i) => i?.name)
            .filter((name): name is string => Boolean(name))
        : [],
      createdAt: s.created_at,
    }));

  return {
    totalScans,
    totalSessions,
    totalDrafts,
    totalCopied,
    totalGoogleClicks,
    directGoogleClicks,
    assistedGoogleClicks,
    legacyGoogleClicks,
    sourceBreakdown,
    windowTruncated,
    monthSummary,
    languageBreakdown,
    styleBreakdown,
    topDishes,
    recentActivity,
  };
}
