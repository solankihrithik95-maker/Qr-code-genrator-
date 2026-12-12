import { NextResponse } from "next/server";
import {
  getFixtureRestaurantBySlug,
  isFixtureModeEnabled,
} from "@/lib/fixtures/demo-restaurant";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { qrEventRequestSchema } from "@/lib/validators/review";
import type { SelectedMenuItemSnapshot } from "@/types/domain";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const parsed = qrEventRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid analytics event.",
      },
      { status: 400 },
    );
  }

  const slug = parsed.data.restaurantSlug.toLowerCase();
  if (isFixtureModeEnabled()) {
    const fixture = getFixtureRestaurantBySlug(slug);
    if (!fixture) {
      return NextResponse.json(
        { ok: false, error: "Restaurant not found." },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true, fixture: true });
  }

  const publicSupabase = createPublicSupabaseClient();
  if (!publicSupabase) {
    return NextResponse.json(
      { ok: false, error: "Database service unavailable." },
      { status: 503 },
    );
  }

  const { data: restaurant, error: restaurantError } = await publicSupabase
    .from("restaurants")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (restaurantError || !restaurant) {
    return NextResponse.json(
      { ok: false, error: "Restaurant not found." },
      { status: 404 },
    );
  }

  const writer = createAdminSupabaseClient() ?? publicSupabase;
  const { error: insertError } = await writer.from("qr_events").insert({
    restaurant_id: restaurant.id,
    event_type: parsed.data.eventType,
  });

  if (insertError) {
    return NextResponse.json(
      { ok: false, error: "Failed to record analytics event." },
      { status: 500 },
    );
  }

  // Optional zero-wait background sync when a diner copies or opens Google using an instant draft
  if (parsed.data.sessionId && parsed.data.draftText) {
    let verifiedItems: SelectedMenuItemSnapshot[] = [];
    const itemIds = parsed.data.selectedItemIds ?? [];

    if (itemIds.length > 0) {
      const { data: menuRows } = await publicSupabase
        .from("menu_items")
        .select("id, name")
        .eq("restaurant_id", restaurant.id)
        .eq("is_active", true)
        .in("id", itemIds);

      if (menuRows && menuRows.length > 0) {
        const nameById = new Map(menuRows.map((row) => [row.id, row.name]));
        verifiedItems = itemIds
          .map((id) => {
            const name = nameById.get(id);
            return name ? { id, name } : null;
          })
          .filter((item): item is SelectedMenuItemSnapshot => item !== null);
      }
    }

    const { error: sessionErr } = await writer.from("review_sessions").insert({
      id: parsed.data.sessionId,
      restaurant_id: restaurant.id,
      selected_items: verifiedItems,
      language: parsed.data.language ?? "english",
    });

    if (!sessionErr) {
      await writer.from("review_drafts").insert({
        restaurant_id: restaurant.id,
        session_id: parsed.data.sessionId,
        draft_text: parsed.data.draftText,
        style: "short",
        generation_source: "fallback",
      });
    }
  }

  return NextResponse.json({ ok: true });
}
