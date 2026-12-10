import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { AGENCY_NAME, AGENCY_WEBSITE_URL, PRODUCT_NAME } from "@/lib/brand";
import { copyTextSyncFirst, copyTextToClipboard } from "@/lib/utils/clipboard";
import { validateGoogleReviewUrl } from "@/lib/validators/google-url";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("Phase 7: Copy & Google Review Link Integration", () => {
  it("handles clipboard copy and sync-first copy safely in non-DOM test environments", async () => {
    expect(await copyTextToClipboard("")).toBe(false);
    expect(await copyTextToClipboard("Ordered Masala Dosa")).toBe(false);
    expect(copyTextSyncFirst("")).toBe(false);
    expect(copyTextSyncFirst("Ordered Masala Dosa")).toBe(false);
  });

  it("uses 1-tap Copy & Open Google Reviews without hardcoding client links", () => {
    const draftCardSource = fs.readFileSync(
      path.join(ROOT, "src/components/customer/ReviewDraftCard.tsx"),
      "utf8",
    );

    expect(draftCardSource).not.toContain("g.page/r/");
    expect(draftCardSource).not.toContain("placeid=");
    expect(draftCardSource).toContain("copyTextSyncFirst");
    expect(draftCardSource).toContain("Copy Review & Open Google Reviews");
    expect(draftCardSource).toContain('target="_blank"');
    expect(draftCardSource).toContain('rel="noopener noreferrer"');
    expect(draftCardSource).toContain("validateGoogleReviewUrl");

    expect(
      validateGoogleReviewUrl("https://g.page/r/CeMBa4QMhN3gEAI/review").valid,
    ).toBe(true);
    expect(
      validateGoogleReviewUrl(
        "https://search.google.com/local/writereview?placeid=ChIJTestPlaceId123",
      ).valid,
    ).toBe(true);
  });

  it("configures Motive Media agency brand constants cleanly", () => {
    expect(PRODUCT_NAME).toBe("Motive Review QR");
    expect(AGENCY_NAME).toBe("Motive Media");
    expect(AGENCY_WEBSITE_URL).toBe("https://motive-media-website.vercel.app");
  });
});
