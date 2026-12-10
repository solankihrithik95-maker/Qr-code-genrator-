import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { copyTextToClipboard } from "@/lib/utils/clipboard";
import { validateGoogleReviewUrl } from "@/lib/validators/google-url";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("Phase 7: Copy & Google Review Link Integration", () => {
  it("handles clipboard copy safely in non-DOM test environments", async () => {
    expect(await copyTextToClipboard("")).toBe(false);
    expect(await copyTextToClipboard("Ordered Masala Dosa")).toBe(false);
  });

  it("validates per-restaurant Google review URLs dynamically without hardcoding", () => {
    const draftCardSource = fs.readFileSync(
      path.join(ROOT, "src/components/customer/ReviewDraftCard.tsx"),
      "utf8",
    );

    expect(draftCardSource).not.toContain("g.page/r/");
    expect(draftCardSource).not.toContain("placeid=");
    expect(draftCardSource).toContain('target="_blank"');
    expect(draftCardSource).toContain('rel="noopener noreferrer"');
    expect(draftCardSource).toContain("validateGoogleReviewUrl");

    expect(
      validateGoogleReviewUrl("https://g.page/r/RestaurantA123/review").valid,
    ).toBe(true);
    expect(
      validateGoogleReviewUrl(
        "https://search.google.com/local/writereview?placeid=ChIJTestPlaceId123",
      ).valid,
    ).toBe(true);
  });
});
