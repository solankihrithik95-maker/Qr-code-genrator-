const RESERVED_SLUGS = new Set([
  "api",
  "auth",
  "dashboard",
  "login",
  "logout",
  "signup",
  "register",
  "r",
  "admin",
  "settings",
  "menu",
  "qr",
  "analytics",
]);

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function validateSlug(slug: string): { valid: true } | { valid: false; error: string } {
  if (slug.length < 2 || slug.length > 80) {
    return {
      valid: false,
      error: "Slug must be between 2 and 80 characters.",
    };
  }

  if (!SLUG_REGEX.test(slug)) {
    return {
      valid: false,
      error: "Slug may only contain lowercase letters, numbers, and single hyphens.",
    };
  }

  if (RESERVED_SLUGS.has(slug)) {
    return {
      valid: false,
      error: `Slug "${slug}" is reserved. Please choose another name.`,
    };
  }

  return { valid: true };
}
