import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabasePublicConfig } from "@/lib/env";

export function createAdminSupabaseClient(): SupabaseClient<Database> | null {
  if (typeof window !== "undefined") {
    throw new Error("createAdminSupabaseClient must never run in the browser.");
  }

  const { url, configured } = getSupabasePublicConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (
    !configured ||
    !serviceRoleKey ||
    serviceRoleKey.startsWith("your-")
  ) {
    return null;
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
