import { describe, expect, it } from "vitest";
import { aggregateRestaurantAnalytics } from "@/lib/analytics/aggregate";

describe("Phase 9: Analytics Aggregation", () => {
  it("returns zeroed metrics cleanly when no real data exists", () => {
    const result = aggregateRestaurantAnalytics({
      events: [],
      sessions: [],
      drafts: [],
    });

    expect(result.totalScans).toBe(0);
    expect(result.totalSessions).toBe(0);
    expect(result.totalDrafts).toBe(0);
    expect(result.totalCopied).toBe(0);
    expect(result.totalGoogleClicks).toBe(0);
    expect(result.topDishes).toEqual([]);
    expect(result.recentActivity).toEqual([]);
    expect(result.languageBreakdown.every((l) => l.count === 0)).toBe(true);
  });

  it("aggregates scans, copies, Google opens, language splits, and top dishes accurately", () => {
    const result = aggregateRestaurantAnalytics({
      events: [
        { event_type: "qr_scan", created_at: "2026-12-10T10:00:00Z" },
        { event_type: "qr_scan", created_at: "2026-12-10T10:05:00Z" },
        { event_type: "review_copied", created_at: "2026-12-10T10:01:00Z" },
        { event_type: "google_link_opened", created_at: "2026-12-10T10:02:00Z" },
      ],
      sessions: [
        {
          id: "s1",
          language: "hinglish",
          selected_items: [
            { id: "i1", name: "Masala Dosa" },
            { id: "i2", name: "Filter Coffee" },
          ],
          created_at: "2026-12-10T10:00:30Z",
        },
        {
          id: "s2",
          language: "english",
          selected_items: [{ id: "i1", name: "Masala Dosa" }],
          created_at: "2026-12-10T10:05:30Z",
        },
      ],
      drafts: [
        {
          style: "natural",
          generation_source: "gemini",
          created_at: "2026-12-10T10:00:31Z",
        },
        {
          style: "short",
          generation_source: "fallback",
          created_at: "2026-12-10T10:05:31Z",
        },
      ],
    });

    expect(result.totalScans).toBe(2);
    expect(result.totalSessions).toBe(2);
    expect(result.totalDrafts).toBe(2);
    expect(result.totalCopied).toBe(1);
    expect(result.totalGoogleClicks).toBe(1);

    expect(result.topDishes[0]).toEqual({ name: "Masala Dosa", count: 2 });
    expect(result.topDishes[1]).toEqual({ name: "Filter Coffee", count: 1 });

    const hinglish = result.languageBreakdown.find(
      (l) => l.language === "hinglish",
    );
    expect(hinglish).toEqual({ language: "hinglish", count: 1, percentage: 50 });

    expect(result.recentActivity[0]?.id).toBe("s2");
  });
});
