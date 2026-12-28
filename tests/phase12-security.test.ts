import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { POST as analyticsEventPost } from "@/app/api/analytics/event/route";
import { POST as generateReviewPost } from "@/app/api/reviews/generate/route";
import { isOwnerGbpGeminiEnabled, isPublicGeminiEnabled } from "@/lib/env";
import {
  EXPERIENCE_HIGHLIGHTS,
  MAX_HIGHLIGHT_SELECTION,
} from "@/lib/reviews/highlights";
import {
  checkRateLimit,
  resetMemoryRateLimitsForTest,
} from "@/lib/security/rate-limit";
import { sanitizeNextPath } from "@/lib/security/redirect";
import { readBoundedJsonBody } from "@/lib/security/request";
import { optionalSafeMediaUrlSchema } from "@/lib/validators/restaurant";
import { generateReviewRequestSchema } from "@/lib/validators/review";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("Phase 12: P0 Security Hardening & P1 Pilot Controls", () => {
  it("sanitizes auth redirect paths strictly to local /dashboard routes", () => {
    expect(sanitizeNextPath(null)).toBe("/dashboard");
    expect(sanitizeNextPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeNextPath("/dashboard/analytics")).toBe("/dashboard/analytics");
    expect(sanitizeNextPath("/dashboard/qr?tab=1")).toBe("/dashboard/qr?tab=1");

    expect(sanitizeNextPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.com/phish")).toBe("/dashboard");
    expect(sanitizeNextPath("/%2f/evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("/%5cevil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("javascript:alert(1)")).toBe("/dashboard");
    expect(sanitizeNextPath("/login")).toBe("/dashboard");
    expect(sanitizeNextPath("/r/apnaa-thhikaanaa")).toBe("/dashboard");
  });

  it("enforces bounded JSON request size before parsing", async () => {
    const oversizedReq = new Request("http://localhost/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pad: "x".repeat(20_000) }),
    });
    const oversized = await readBoundedJsonBody(oversizedReq, 8_192);
    expect(oversized.ok).toBe(false);
    if (!oversized.ok) {
      expect(oversized.status).toBe(413);
    }

    const malformedReq = new Request("http://localhost/api/analytics/event", {
      method: "POST",
      body: "{bad json",
    });
    const malformed = await readBoundedJsonBody(malformedReq, 8_192);
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) {
      expect(malformed.status).toBe(400);
    }
  });

  it("throttles bursts past maxHits while permitting normal room traffic", async () => {
    resetMemoryRateLimitsForTest();
    for (let i = 0; i < 5; i += 1) {
      const res = await checkRateLimit({
        bucketKey: "test-bucket",
        windowSeconds: 60,
        maxHits: 5,
      });
      expect(res.allowed).toBe(true);
    }
    const blocked = await checkRateLimit({
      bucketKey: "test-bucket",
      windowSeconds: 60,
      maxHits: 5,
    });
    expect(blocked.allowed).toBe(false);
  });

  it("defaults optional Gemini AI flags OFF even if an API key exists", () => {
    const origPublic = process.env.ENABLE_PUBLIC_GEMINI_AI;
    const origOwner = process.env.ENABLE_OWNER_GBP_GEMINI_AI;
    const origKey = process.env.GEMINI_API_KEY;

    delete process.env.ENABLE_PUBLIC_GEMINI_AI;
    delete process.env.ENABLE_OWNER_GBP_GEMINI_AI;
    process.env.GEMINI_API_KEY = "AIzaTestKeyForFlagVerificationOnly";

    try {
      expect(isPublicGeminiEnabled()).toBe(false);
      expect(isOwnerGbpGeminiEnabled()).toBe(false);

      process.env.ENABLE_PUBLIC_GEMINI_AI = "true";
      expect(isPublicGeminiEnabled()).toBe(true);
      expect(isOwnerGbpGeminiEnabled()).toBe(false);
    } finally {
      if (origPublic !== undefined) process.env.ENABLE_PUBLIC_GEMINI_AI = origPublic;
      else delete process.env.ENABLE_PUBLIC_GEMINI_AI;
      if (origOwner !== undefined) process.env.ENABLE_OWNER_GBP_GEMINI_AI = origOwner;
      else delete process.env.ENABLE_OWNER_GBP_GEMINI_AI;
      if (origKey !== undefined) process.env.GEMINI_API_KEY = origKey;
      else delete process.env.GEMINI_API_KEY;
    }
  });

  it("balances positive vs critical highlights and keeps cap consistent across schema and UI", () => {
    const positives = EXPERIENCE_HIGHLIGHTS.filter((h) => h.polarity === "positive");
    const criticals = EXPERIENCE_HIGHLIGHTS.filter((h) => h.polarity === "critical");
    expect(positives.length).toBe(criticals.length);
    expect(MAX_HIGHLIGHT_SELECTION).toBe(3);

    const overCap = generateReviewRequestSchema.safeParse({
      restaurantSlug: "apnaa-thhikaanaa",
      highlightIds: [
        "good_taste",
        "fresh_hot",
        "quick_service",
        "friendly_staff",
      ],
    });
    expect(overCap.success).toBe(false);
  });

  it("fails closed (503) without secret leakage when service-role writer is missing", async () => {
    const origFixtures = process.env.QR_USE_FIXTURES;
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const origService = process.env.SUPABASE_SERVICE_ROLE_KEY;

    delete process.env.QR_USE_FIXTURES;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-placeholder-valid-looking";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "your-supabase-service-role-key";

    try {
      const evRes = await analyticsEventPost(
        new Request("http://localhost/api/analytics/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restaurantSlug: "apnaa-thhikaanaa",
            eventType: "qr_scan",
            source: "counter",
          }),
        }),
      );
      expect(evRes.status).toBe(503);
      const evText = await evRes.text();
      expect(evText).not.toContain("SUPABASE_SERVICE_ROLE_KEY");

      const genRes = await generateReviewPost(
        new Request("http://localhost/api/reviews/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restaurantSlug: "apnaa-thhikaanaa",
            language: "english",
            experienceNote: "Fresh dosa, warm sambar",
          }),
        }),
      );
      expect(genRes.status).toBe(503);
    } finally {
      if (origFixtures !== undefined) process.env.QR_USE_FIXTURES = origFixtures;
      else delete process.env.QR_USE_FIXTURES;
      if (origUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
      else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (origAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origAnon;
      else delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (origService !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = origService;
      else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    }
  });

  it("includes forward SQL migrations 006 and 007 locking profiles, anon writes, and pause/placement schema", () => {
    const m006 = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/006_p0_security_hardening.sql"),
      "utf8",
    );
    expect(m006).toContain("DROP POLICY IF EXISTS \"Users can update own profile\"");
    expect(m006).toContain("REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated");
    expect(m006).toContain("REVOKE INSERT, UPDATE, DELETE ON\n  public.review_sessions,\n  public.review_drafts,\n  public.qr_events\nFROM anon, authenticated");
    expect(m006).toContain("AND is_active = true");
    expect(m006).toContain("CREATE OR REPLACE FUNCTION public.consume_rate_limit");

    const m007 = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/007_p1_placement_and_pause.sql"),
      "utf8",
    );
    expect(m007).toContain("ADD COLUMN IF NOT EXISTS public_enabled boolean NOT NULL DEFAULT true");
    expect(m007).toContain("idx_qr_events_restaurant_client_event");
    expect(m007).toContain("get_restaurant_analytics_summary");

    // Server routes never fall back to publicSupabase for writes
    const evRoute = fs.readFileSync(
      path.join(ROOT, "src/app/api/analytics/event/route.ts"),
      "utf8",
    );
    expect(evRoute).not.toContain("createAdminSupabaseClient() ?? publicSupabase");
    expect(evRoute).not.toContain("draftText");

    const genRoute = fs.readFileSync(
      path.join(ROOT, "src/app/api/reviews/generate/route.ts"),
      "utf8",
    );
    expect(genRoute).not.toContain("createAdminSupabaseClient() ?? publicSupabase");
  });

  it("blocks unsafe media schemes and configures baseline HTTP security headers", () => {
    expect(
      optionalSafeMediaUrlSchema.safeParse("/images/apnaa/upma.jpg").success,
    ).toBe(true);
    expect(
      optionalSafeMediaUrlSchema.safeParse(
        "https://zgwowefmatxwxhwtbaun.supabase.co/storage/v1/object/public/restaurant-assets/logo.png",
      ).success,
    ).toBe(true);

    expect(
      optionalSafeMediaUrlSchema.safeParse("javascript:alert(1)").success,
    ).toBe(false);
    expect(
      optionalSafeMediaUrlSchema.safeParse("http://insecure.example.com/a.jpg")
        .success,
    ).toBe(false);
    expect(
      optionalSafeMediaUrlSchema.safeParse("data:text/html,<script>alert(1)</script>")
        .success,
    ).toBe(false);
    expect(
      optionalSafeMediaUrlSchema.safeParse("/images/../secrets.txt").success,
    ).toBe(false);

    const nextConfig = fs.readFileSync(
      path.join(ROOT, "next.config.ts"),
      "utf8",
    );
    expect(nextConfig).toContain("X-Frame-Options");
    expect(nextConfig).toContain("X-Content-Type-Options");
    expect(nextConfig).toContain("frame-ancestors 'none'");
  });
});
