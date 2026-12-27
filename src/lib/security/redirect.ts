const ALLOWED_NEXT_PREFIXES = ["/dashboard"] as const;

/**
 * Validates post-authentication redirect paths to strict local `/dashboard`
 * destinations. Blocks protocol-relative (`//`), backslash (`/\`), control
 * characters, URL schemes (`http:`, `javascript:`), and encoded bypasses.
 */
export function sanitizeNextPath(
  rawNext: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!rawNext || typeof rawNext !== "string") {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (!trimmed || trimmed.length > 200) {
    return fallback;
  }

  if (/[\r\n\t\0\\]/.test(trimmed) || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return fallback;
  }

  if (
    /[\r\n\t\0\\]/.test(decoded) ||
    !decoded.startsWith("/") ||
    decoded.startsWith("//") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(decoded)
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, "https://local.invalid");
  } catch {
    return fallback;
  }

  if (parsed.origin !== "https://local.invalid") {
    return fallback;
  }

  const isAllowedPath = ALLOWED_NEXT_PREFIXES.some(
    (prefix) =>
      parsed.pathname === prefix || parsed.pathname.startsWith(`${prefix}/`),
  );
  if (!isAllowedPath) {
    return fallback;
  }

  return `${parsed.pathname}${parsed.search}`;
}
