export type GoogleReviewLinkValidationResult =
  | {
      valid: true;
      normalizedUrl: string;
      linkKind: "direct_review" | "maps_link";
    }
  | {
      valid: false;
      error: string;
    };

const GOOGLE_MAPS_HOST_PATTERN =
  /^(?:www\.|maps\.)?google\.(?:com|co\.in|co\.uk|ca|com\.au|de|fr|ae|sg)$/i;

/**
 * Validates that a configured URL points to an HTTPS Google Business Profile
 * review dialog or official Google Maps listing. Never allows non-Google or
 * unsafe URL schemes (e.g. javascript:, data:, http:).
 */
export function validateGoogleReviewUrl(
  rawUrl: string,
): GoogleReviewLinkValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: "Google Review URL is required." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Enter a valid URL starting with https://",
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Google Review URL must use HTTPS.",
    };
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;

  // 1. Official Google Business Profile short review link: https://g.page/r/<id>/review
  if (host === "g.page") {
    if (!/^\/r\/[A-Za-z0-9_-]+(?:\/review)?\/?$/.test(path)) {
      return {
        valid: false,
        error:
          "g.page links should look like https://g.page/r/YOUR_CODE/review",
      };
    }

    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      linkKind: path.includes("/review") ? "direct_review" : "maps_link",
    };
  }

  // 2. Direct Place ID review link: https://search.google.com/local/writereview?placeid=...
  if (host === "search.google.com") {
    const hasValidPath =
      path === "/local/writereview" || path === "/local/reviews";
    const hasPlaceIdentifier =
      parsed.searchParams.has("placeid") || parsed.searchParams.has("ludocid");

    if (!hasValidPath || !hasPlaceIdentifier) {
      return {
        valid: false,
        error:
          "search.google.com links must point to /local/writereview?placeid=...",
      };
    }

    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      linkKind: "direct_review",
    };
  }

  // 3. Google Maps short links: https://maps.app.goo.gl/... or https://goo.gl/maps/...
  if (host === "maps.app.goo.gl") {
    if (!/^\/[A-Za-z0-9_-]+$/.test(path)) {
      return {
        valid: false,
        error: "Invalid maps.app.goo.gl link path.",
      };
    }
    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      linkKind: "maps_link",
    };
  }

  if (host === "goo.gl") {
    if (!path.startsWith("/maps/")) {
      return {
        valid: false,
        error: "Only goo.gl/maps/... links are supported on goo.gl.",
      };
    }
    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      linkKind: "maps_link",
    };
  }

  // 4. Full Google Maps listing URLs: https://www.google.com/maps/... or https://maps.google.com/...
  if (GOOGLE_MAPS_HOST_PATTERN.test(host)) {
    const isMapsPath = path === "/maps" || path.startsWith("/maps/");
    const isMapsSubdomain = host.startsWith("maps.");

    if (!isMapsPath && !isMapsSubdomain) {
      return {
        valid: false,
        error: "Google URL must point to Google Maps (/maps/...) or a direct GBP review link.",
      };
    }

    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      linkKind: "maps_link",
    };
  }

  return {
    valid: false,
    error:
      "Unsupported URL. Use a Google Business Profile link (g.page/r/.../review, search.google.com/local/writereview?placeid=..., or maps.app.goo.gl/...).",
  };
}
