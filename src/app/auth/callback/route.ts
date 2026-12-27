import { NextResponse } from "next/server";
import { sanitizeNextPath } from "@/lib/security/redirect";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { restaurantProfileSchema } from "@/lib/validators/restaurant";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const safeNext = sanitizeNextPath(requestUrl.searchParams.get("next"));

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(new URL("/login", requestUrl.origin));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        new URL(
          `/login?error=${encodeURIComponent("Authentication link expired or invalid.")}`,
          requestUrl.origin,
        ),
      );
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingProfile && user.user_metadata) {
      const parsed = restaurantProfileSchema.safeParse({
        name: user.user_metadata.restaurant_name,
        slug: user.user_metadata.restaurant_slug,
        google_review_url: user.user_metadata.google_review_url,
        default_language: user.user_metadata.default_language ?? "english",
        description: user.user_metadata.description,
      });

      if (parsed.success) {
        await supabase.rpc("create_restaurant_for_current_user", {
          p_name: parsed.data.name,
          p_slug: parsed.data.slug,
          p_google_review_url: parsed.data.google_review_url,
          p_default_language: parsed.data.default_language,
          p_description: parsed.data.description,
        });
      }
    }
  }

  const destination = new URL(safeNext, requestUrl.origin);
  if (destination.origin !== requestUrl.origin) {
    return NextResponse.redirect(new URL("/dashboard", requestUrl.origin));
  }

  return NextResponse.redirect(destination);
}
