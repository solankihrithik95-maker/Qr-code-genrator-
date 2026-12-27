import { NextResponse } from "next/server";
import {
  getFixtureRestaurantBySlug,
  isFixtureModeEnabled,
} from "@/lib/fixtures/demo-restaurant";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIpHash, readBoundedJsonBody } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { qrEventRequestSchema } from "@/lib/validators/review";
import type { SelectedMenuItemSnapshot } from "@/types/domain";

const MINIMIZED_DRAFT_MARKER = "[minimized-event-sync]";

export async function POST(request: Request) {
  const bodyResult = await readBoundedJsonBody(request, 8_192);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { ok: false, error: bodyResult.error },
      { status: bodyResult.status },
    );
  }

  const parsed = qrEventRequestSchema.safeParse(bodyResult.data);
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

  // Require trusted server-side writer (never allow anonymous fallback inserts)
  const writer = createAdminSupabaseClient();
  const publicSupabase = createPublicSupabaseClient();
  if (!writer || !publicSupabase) {
    return NextResponse.json(
      { ok: false, error: "Analytics writer is unavailable." },
      { status: 503 },
    );
  }

  // Rate limits generous enough for busy shared restaurant Wi-Fi NATs
  const ipHash = getClientIpHash(request);
  const [ipLimit, tenantLimit] = await Promise.all([
    checkRateLimit({
      bucketKey: `qrev:ip:${ipHash}`,
      windowSeconds: 60,
      maxHits: 60,
      adminSupabase: writer,
    }),
    checkRateLimit({
      bucketKey: `qrev:slug:${slug}`,
      windowSeconds: 60,
      maxHits: 300,
      adminSupabase: writer,
    }),
  ]);

  if (!ipLimit.allowed || !tenantLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Analytics rate limit exceeded." },
      { status: 429 },
    );
  }

  const { data: restaurantRow, error: restaurantError } = await writer
    .from("restaurants")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (restaurantError || !restaurantRow) {
    return NextResponse.json(
      { ok: false, error: "Restaurant not found." },
      { status: 404 },
    );
  }

  if (
    "public_enabled" in restaurantRow &&
    restaurantRow.public_enabled === false
  ) {
    return NextResponse.json(
      { ok: false, error: "This restaurant QR flow is currently paused." },
      { status: 403 },
    );
  }

  let deduped = false;
  let { error: insertError } = await writer.from("qr_events").insert({
    restaurant_id: restaurantRow.id,
    event_type: parsed.data.eventType,
    source: parsed.data.source,
    flow_mode: parsed.data.flowMode ?? null,
    client_event_id: parsed.data.clientEventId ?? null,
  });

  // Backwards-compatibility before 007 columns exist in Postgres (code 42703)
  if (insertError?.code === "42703") {
    const legacy = await writer.from("qr_events").insert({
      restaurant_id: restaurantRow.id,
      event_type: parsed.data.eventType,
    });
    insertError = legacy.error;
  } else if (insertError?.code === "23505" && parsed.data.clientEventId) {
    // Idempotent retry of the same clientEventId resolves to one logical event
    deduped = true;
    insertError = null;
  }

  if (insertError) {
    return NextResponse.json(
      { ok: false, error: "Failed to record analytics event." },
      { status: 500 },
    );
  }

  // Optional non-PII session sync (selected dishes + language only, no draft text)
  if (!deduped && parsed.data.sessionId) {
    let verifiedItems: SelectedMenuItemSnapshot[] = [];
    const itemIds = parsed.data.selectedItemIds ?? [];

    if (itemIds.length > 0) {
      const { data: menuRows } = await publicSupabase
        .from("menu_items")
        .select("id, name")
        .eq("restaurant_id", restaurantRow.id)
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

    const { error: sessionErr } = await writer.from("review_sessions").upsert(
      {
        id: parsed.data.sessionId,
        restaurant_id: restaurantRow.id,
        selected_items: verifiedItems,
        language: parsed.data.language ?? "english",
      },
      { onConflict: "id", ignoreDuplicates: true },
    );

    if (!sessionErr && parsed.data.flowMode === "assisted") {
      const { count } = await writer
        .from("review_drafts")
        .select("id", { count: "exact", head: true })
        .eq("session_id", parsed.data.sessionId);

      if ((count ?? 0) === 0) {
        await writer.from("review_drafts").insert({
          restaurant_id: restaurantRow.id,
          session_id: parsed.data.sessionId,
          draft_text: MINIMIZED_DRAFT_MARKER,
          style: "short",
          generation_source: "fallback",
        });
      }
    }
  }

  return NextResponse.json({ ok: true, deduped });
}
