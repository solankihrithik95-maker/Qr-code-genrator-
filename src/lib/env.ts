export interface EnvStatus {
  supabaseUrlConfigured: boolean;
  supabaseAnonKeyConfigured: boolean;
  supabaseServiceRoleConfigured: boolean;
  geminiConfigured: boolean;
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

  return {
    supabaseUrlConfigured: isPresent(supabase.url),
    supabaseAnonKeyConfigured: isPresent(supabase.anonKey),
    supabaseServiceRoleConfigured: isPresent(process.env.SUPABASE_SERVICE_ROLE_KEY),
    geminiConfigured: isPresent(process.env.GEMINI_API_KEY),
    geminiModel: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    appUrl: getPublicAppUrl(),
  };
}
