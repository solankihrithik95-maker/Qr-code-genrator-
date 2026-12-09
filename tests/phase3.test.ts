import { describe, expect, it } from "vitest";
import { buildLogoStoragePath } from "@/components/dashboard/DashboardShell";
import { restaurantProfileSchema } from "@/lib/validators/restaurant";
import { validateGoogleReviewUrl } from "@/lib/validators/google-url";

describe("Phase 3: Admin Dashboard & Settings Helpers", () => {
  it("scopes logo uploads inside the tenant restaurantId folder", () => {
    const restaurantId = "123e4567-e89b-12d3-a456-426614174000";
    const path = buildLogoStoragePath(restaurantId, "PNG");

    expect(path.startsWith(`${restaurantId}/logo-`)).toBe(true);
    expect(path.endsWith(".png")).toBe(true);
  });

  it("distinguishes direct Google review links from general Google Maps links", () => {
    const direct = validateGoogleReviewUrl(
      "https://g.page/r/CaBcDeFgHiJk/review",
    );
    expect(direct.valid).toBe(true);
    if (direct.valid) {
      expect(direct.linkKind).toBe("direct_review");
    }

    const maps = validateGoogleReviewUrl("https://maps.app.goo.gl/abc123XYZ");
    expect(maps.valid).toBe(true);
    if (maps.valid) {
      expect(maps.linkKind).toBe("maps_link");
    }
  });

  it("rejects invalid settings updates before database persistence", () => {
    const invalid = restaurantProfileSchema.safeParse({
      name: "Apnaa Thhikaanaa",
      slug: "login",
      google_review_url: "https://notgoogle.example/review",
      default_language: "english",
    });

    expect(invalid.success).toBe(false);
  });
});
