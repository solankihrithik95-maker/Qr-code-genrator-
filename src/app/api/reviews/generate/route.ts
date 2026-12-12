import { NextResponse } from "next/server";
import { generateReviewDraft } from "@/lib/ai/gemini";
import {
  getFixtureRestaurantBySlug,
  isFixtureModeEnabled,
} from "@/lib/fixtures/demo-restaurant";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { generateReviewRequestSchema } from "@/lib/validators/review";
import type { SelectedMenuItemSnapshot } from "@/types/domain";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = generateReviewRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid review request.",
      },
      { status: 400 },
    );
  }

  const slug = parsed.data.restaurantSlug.toLowerCase();

  // Fixture mode isolates local demos & verification from production Supabase
  if (isFixtureModeEnabled()) {
    const fixture = getFixtureRestaurantBySlug(slug);
    if (!fixture) {
      return NextResponse.json(
        { ok: false, error: "Restaurant not found." },
        { status: 404 },
      );
    }

    const activeById = new Map(
      fixture.items
        .filter((item) => item.is_active)
        .map((item) => [item.id, item.name]),
    );
    const verifiedItems = parsed.data.selectedItemIds
      .map((id) => {
        const name = activeById.get(id);
        return name ? { id, name } : null;
      })
      .filter((item): item is SelectedMenuItemSnapshot => item !== null);

    const { draftText, generationSource } = await generateReviewDraft({
      restaurantName: fixture.restaurant.name,
      dishNames: verifiedItems.map((item) => item.name),
      language: parsed.data.language,
      style: parsed.data.style,
      highlightIds: parsed.data.highlightIds,
      experienceNote: parsed.data.experienceNote,
    });

    if (!draftText) {
      return NextResponse.json(
        {
          ok: false,
          error: "Please tap a highlight or share a short note first.",
        },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      fixture: true,
      sessionId: crypto.randomUUID(),
      draftText,
      generationSource,
      selectedItems: verifiedItems,
    });
  }

  const publicSupabase = createPublicSupabaseClient();
  if (!publicSupabase) {
    return NextResponse.json(
      { ok: false, error: "Database service is not configured." },
      { status: 503 },
    );
  }

  const { data: restaurant, error: restaurantError } = await publicSupabase
    .from("restaurants")
    .select("id, name, slug")
    .eq("slug", slug)
    .maybeSingle();

  if (restaurantError || !restaurant) {
    return NextResponse.json(
      { ok: false, error: "Restaurant not found." },
      { status: 404 },
    );
  }

  // Server-authoritative dish lookup: only allow active menu items owned by this restaurant
  let verifiedItems: SelectedMenuItemSnapshot[] = [];
  if (parsed.data.selectedItemIds.length > 0) {
    const { data: menuRows } = await publicSupabase
      .from("menu_items")
      .select("id, name")
      .eq("restaurant_id", restaurant.id)
      .eq("is_active", true)
      .in("id", parsed.data.selectedItemIds);

    if (menuRows && menuRows.length > 0) {
      const nameById = new Map(menuRows.map((row) => [row.id, row.name]));
      verifiedItems = parsed.data.selectedItemIds
        .map((id) => {
          const name = nameById.get(id);
          return name ? { id, name } : null;
        })
        .filter((item): item is SelectedMenuItemSnapshot => item !== null);
    }
  }

  const { draftText, generationSource } = await generateReviewDraft({
    restaurantName: restaurant.name,
    dishNames: verifiedItems.map((item) => item.name),
    language: parsed.data.language,
    style: parsed.data.style,
    highlightIds: parsed.data.highlightIds,
    experienceNote: parsed.data.experienceNote,
  });

  if (!draftText) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please tap a highlight or share a short note first.",
      },
      { status: 400 },
    );
  }

  // Persist session & draft cleanly without requiring anon SELECT privileges
  const writer = createAdminSupabaseClient() ?? publicSupabase;
  const sessionId = crypto.randomUUID();

  const { error: sessionErr } = await writer.from("review_sessions").insert({
    id: sessionId,
    restaurant_id: restaurant.id,
    selected_items: verifiedItems,
    language: parsed.data.language,
  });

  if (!sessionErr) {
    await writer.from("review_drafts").insert({
      restaurant_id: restaurant.id,
      session_id: sessionId,
      draft_text: draftText,
      style: parsed.data.style,
      generation_source: generationSource,
    });
  }

  return NextResponse.json({
    ok: true,
    sessionId,
    draftText,
    generationSource,
    selectedItems: verifiedItems,
  });
}
