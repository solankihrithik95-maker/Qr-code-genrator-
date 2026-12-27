export interface EnvStatus {
  supabaseUrlConfigured: boolean;
  supabaseAnonKeyConfigured: boolean;
  supabaseServiceRoleConfigured: boolean;
  geminiConfigured: boolean;
  publicGeminiEnabled: boolean;
  ownerGbpGeminiEnabled: boolean;
  geminiModel: string;
  appUrl: string;
}

const DEFAULT_APP_URL = "http://localhost:3000";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

function isPresent(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("your-") || trimmed.includes("your-project-ref")) {
    return false;
  }
  return true;
}

function isEnabledFlag(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes";
}

export function isGeminiApiKeyConfigured(): boolean {
  return isPresent(process.env.GEMINI_API_KEY);
}

/**
 * Public Gemini generation is explicitly OFF by default until provider age
 * eligibility (under-18 restriction) and data-processing terms are cleared.
 */
export function isPublicGeminiEnabled(): boolean {
  return (
    isEnabledFlag(process.env.ENABLE_PUBLIC_GEMINI_AI) &&
    isGeminiApiKeyConfigured()
  );
}

/**
 * Owner-side GBP Gemini drafting is explicitly OFF by default so customer review
 * text is not sent to third-party unpaid endpoints unless explicitly enabled.
 */
export function isOwnerGbpGeminiEnabled(): boolean {
  return (
    isEnabledFlag(process.env.ENABLE_OWNER_GBP_GEMINI_AI) &&
    isGeminiApiKeyConfigured()
  );
}

export function getPublicAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && configured.startsWith("http")) {
    return configured.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`.replace(/\/+$/, "");
  }
  return DEFAULT_APP_URL;
}

export function getSupabasePublicConfig(): {
  url: string;
  anonKey: string;
  configured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const configured = isPresent(url) && isPresent(anonKey);

  return { url, anonKey, configured };
}

export function getServerEnvStatus(): EnvStatus {
  const supabase = getSupabasePublicConfig();
  const publicGeminiEnabled = isPublicGeminiEnabled();
  const ownerGbpGeminiEnabled = isOwnerGbpGeminiEnabled();

  return {
    supabaseUrlConfigured: isPresent(supabase.url),
    supabaseAnonKeyConfigured: isPresent(supabase.anonKey),
    supabaseServiceRoleConfigured: isPresent(process.env.SUPABASE_SERVICE_ROLE_KEY),
    geminiConfigured: publicGeminiEnabled || ownerGbpGeminiEnabled,
    publicGeminiEnabled,
    ownerGbpGeminiEnabled,
    geminiModel: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    appUrl: getPublicAppUrl(),
  };
}
