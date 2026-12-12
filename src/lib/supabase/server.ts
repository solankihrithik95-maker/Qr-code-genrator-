import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabasePublicConfig } from "@/lib/env";

export async function createServerSupabaseClient(): Promise<SupabaseClient<Database> | null> {
  // Ensure Next.js 16 Cache Components / Partial Prefetching defers Supabase's
  // internal Date.now() session checks to request time inside <Suspense>.
  await io();

  const { url, anonKey, configured } = getSupabasePublicConfig();
  if (!configured) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component where setting cookies is not allowed.
          // Proxy refreshes the session cookie before rendering.
        }
      },
    },
  });
}
