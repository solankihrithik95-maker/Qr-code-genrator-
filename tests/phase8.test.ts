import { describe, expect, it } from "vitest";
import {
  buildRestaurantQrUrl,
  generateQrDataUrl,
  generateQrSvg,
} from "@/lib/qr/generate-qr";

describe("Phase 8: Dynamic QR Code Generation", () => {
  it("builds normalized restaurant QR URLs without double slashes", () => {
    expect(
      buildRestaurantQrUrl("https://menureview.vercel.app/", "apnaa-thhikaanaa"),
    ).toBe("https://menureview.vercel.app/r/apnaa-thhikaanaa");
    expect(
      buildRestaurantQrUrl("http://localhost:3000", "/restaurant-b"),
    ).toBe("http://localhost:3000/r/restaurant-b");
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
