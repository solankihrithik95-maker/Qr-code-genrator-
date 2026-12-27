import { NextResponse } from "next/server";
import { generateFallbackDraft } from "@/lib/ai/fallback-generator";
import { generateReviewDraft } from "@/lib/ai/gemini";
import { isPublicGeminiEnabled } from "@/lib/env";
import {
  getFixtureRestaurantBySlug,
  isFixtureModeEnabled,
} from "@/lib/fixtures/demo-restaurant";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIpHash, readBoundedJsonBody } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { generateReviewRequestSchema } from "@/lib/validators/review";
import type { SelectedMenuItemSnapshot } from "@/types/domain";

const MINIMIZED_DRAFT_MARKER = "[minimized-ephemeral-draft]";

export async function POST(request: Request) {
  const bodyResult = await readBoundedJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { ok: false, error: bodyResult.error },
      { status: bodyResult.status },
    );
  }

  const parsed = generateReviewRequestSchema.safeParse(bodyResult.data);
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

  // Require trusted server writer (never fall back to anonymous DB writes)
  const writer = createAdminSupabaseClient();
  const publicSupabase = createPublicSupabaseClient();
  if (!writer || !publicSupabase) {
    return NextResponse.json(
      { ok: false, error: "Service writer is unavailable." },
      { status: 503 },
    );
  }

  const ipHash = getClientIpHash(request);
  const [ipLimit, slugLimit] = await Promise.all([
    checkRateLimit({
      bucketKey: `revgen:ip:${ipHash}`,
      windowSeconds: 60,
      maxHits: 12,
      adminSupabase: writer,
    }),
    checkRateLimit({
      bucketKey: `revgen:slug:${slug}`,
      windowSeconds: 600,
      maxHits: 60,
      adminSupabase: writer,
    }),
  ]);

  if (!ipLimit.allowed || !slugLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Rate limit exceeded. Please edit your instant draft or open Google directly.",
      },
      { status: 429 },
    );
  }

  // Select '*' safely supports pre-007 schemas while enforcing pause once 007 lands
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

  let verifiedItems: SelectedMenuItemSnapshot[] = [];
  if (parsed.data.selectedItemIds.length > 0) {
    const { data: menuRows } = await publicSupabase
      .from("menu_items")
      .select("id, name")
      .eq("restaurant_id", restaurantRow.id)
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

  // Optional shared daily Gemini quota budget across all tenants
  let aiBlockedByDailyBudget = false;
  if (isPublicGeminiEnabled()) {
    const dayKey = new Date().toISOString().slice(0, 10);
    const dailyBudget = await checkRateLimit({
      bucketKey: `gemini:daily:${dayKey}`,
      windowSeconds: 86_400,
      maxHits: 200,
      adminSupabase: writer,
    });
    if (!dailyBudget.allowed) {
      aiBlockedByDailyBudget = true;
    }
  }

  const draftInput = {
    restaurantName: restaurantRow.name,
    dishNames: verifiedItems.map((item) => item.name),
    language: parsed.data.language,
    style: parsed.data.style,
    highlightIds: parsed.data.highlightIds,
    experienceNote: parsed.data.experienceNote,
  };

  const { draftText, generationSource } = aiBlockedByDailyBudget
    ? {
        draftText: generateFallbackDraft(draftInput),
        generationSource: "fallback" as const,
      }
    : await generateReviewDraft(draftInput);

  if (!draftText) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please tap a highlight or share a short note first.",
      },
      { status: 400 },
    );
  }

  // Record minimal metadata (dishes, language, style, source) WITHOUT storing
  // raw guest free-text notes in review_drafts.draft_text.
  const sessionId = crypto.randomUUID();

  const { error: sessionErr } = await writer.from("review_sessions").insert({
    id: sessionId,
    restaurant_id: restaurantRow.id,
    selected_items: verifiedItems,
    language: parsed.data.language,
  });

  if (!sessionErr) {
    await writer.from("review_drafts").insert({
      restaurant_id: restaurantRow.id,
      session_id: sessionId,
      draft_text: MINIMIZED_DRAFT_MARKER,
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
