import { describe, expect, it } from "vitest";
import {
  buildRestaurantQrUrl,
  generateQrDataUrl,
  generateQrSvg,
} from "@/lib/qr/generate-qr";
import { normalizeQrSource } from "@/types/domain";

describe("Phase 8: Dynamic QR Code Generation", () => {
  it("builds normalized restaurant QR URLs and placement links without double slashes", () => {
    expect(
      buildRestaurantQrUrl("https://motiveqr.in/", "apnaa-thhikaanaa"),
    ).toBe("https://motiveqr.in/r/apnaa-thhikaanaa");
    expect(
      buildRestaurantQrUrl("http://localhost:3000", "/restaurant-b"),
    ).toBe("http://localhost:3000/r/restaurant-b");
    expect(
      buildRestaurantQrUrl("https://motiveqr.in", "apnaa-thhikaanaa", "counter"),
    ).toBe("https://motiveqr.in/r/apnaa-thhikaanaa?src=counter");
    expect(
      buildRestaurantQrUrl("https://motiveqr.in", "apnaa-thhikaanaa", "receipt"),
    ).toBe("https://motiveqr.in/r/apnaa-thhikaanaa?src=receipt");

    expect(normalizeQrSource("Counter")).toBe("counter");
    expect(normalizeQrSource("table")).toBe("table");
    expect(normalizeQrSource("receipt")).toBe("receipt");
    expect(normalizeQrSource("arbitrary-garbage")).toBe("unknown");
    expect(normalizeQrSource(undefined)).toBe("unknown");
  });

  it("generates PNG data URLs and SVG markup for dynamic restaurant URLs", async () => {
    const url = buildRestaurantQrUrl(
      "https://menureview.vercel.app",
      "apnaa-thhikaanaa",
    );

    const png = await generateQrDataUrl(url, 512);
    expect(png.startsWith("data:image/png;base64,")).toBe(true);

    const svg = await generateQrSvg(url);
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
  });
});
