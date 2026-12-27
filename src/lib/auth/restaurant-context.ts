import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AdminRole, Profile, Restaurant } from "@/types/domain";

export type AdminAuthContext =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "suspended"; user: User }
  | { status: "needs_restaurant"; user: User }
  | {
      status: "ready";
      user: User;
      profile: Profile;
      restaurant: Restaurant;
    };

export function canManageMenu(role: AdminRole): boolean {
  return role === "owner" || role === "manager";
}

export function canManageRestaurantSettings(role: AdminRole): boolean {
  return role === "owner";
}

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

  if ((profile as Profile).is_active === false) {
    return { status: "suspended", user };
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
