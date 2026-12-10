import QRCode from "qrcode";

export function buildRestaurantQrUrl(baseUrl: string, slug: string): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  const cleanSlug = slug.trim().replace(/^\/+/, "");
  return `${cleanBase}/r/${cleanSlug}`;
}

export async function generateQrDataUrl(
  targetUrl: string,
  size = 1024,
): Promise<string> {
  return QRCode.toDataURL(targetUrl, {
    width: size,
    margin: 2,
    errorCorrectionLevel: "H",
    color: {
      dark: "#1F1916",
      light: "#FFFFFF",
    },
  });
}

export async function generateQrSvg(targetUrl: string): Promise<string> {
  return QRCode.toString(targetUrl, {
    type: "svg",
    margin: 2,
    errorCorrectionLevel: "H",
    color: {
      dark: "#1F1916",
      light: "#FFFFFF",
    },
  });
}
