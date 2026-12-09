import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Profile, Restaurant } from "@/types/domain";

export type AdminAuthContext =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "needs_restaurant"; user: User }
  | {
      status: "ready";
      user: User;
      profile: Profile;
      restaurant: Restaurant;
    };

export async function getAuthenticatedAdminContext(): Promise<AdminAuthContext> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { status: "unconfigured" };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: "unauthenticated" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) {
    return { status: "needs_restaurant", user };
  }

  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("*")
    .eq("id", profile.restaurant_id)
    .maybeSingle();

  if (!restaurant) {
    return { status: "needs_restaurant", user };
  }

  return {
    status: "ready",
    user,
    profile: profile as Profile,
    restaurant: restaurant as Restaurant,
  };
}
