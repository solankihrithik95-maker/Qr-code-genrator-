export const PRODUCT_NAME = "Motive Review QR";
export const AGENCY_NAME = "Motive Media";
export const AGENCY_TAGLINE =
  "Content Creation • Reels • Branding • Social Media Growth";
export const AGENCY_WEBSITE_URL = "https://motive-media-website.vercel.app";
export const BRAND_LOGO_PATH = "/motive-media-logo.png";

export const WHATSAPP_NUMBER_DISPLAY = "+91 96532 18642";
export const WHATSAPP_NUMBER_E164 = "919653218642";
export const DEFAULT_WHATSAPP_BOOKING_MESSAGE =
  "Hi, I’d like to try the review QR for my restaurant. Restaurant name: __. Area: __.";

export function buildWhatsAppUrl(
  message: string = DEFAULT_WHATSAPP_BOOKING_MESSAGE,
): string {
  return `https://wa.me/${WHATSAPP_NUMBER_E164}?text=${encodeURIComponent(message)}`;
}
