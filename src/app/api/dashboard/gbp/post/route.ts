import { NextResponse } from "next/server";
import { z } from "zod";
import {
  canManageMenu,
  getAuthenticatedAdminContext,
} from "@/lib/auth/restaurant-context";
import { generateGoogleBusinessPost } from "@/lib/ai/gbp";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { readBoundedJsonBody } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  gbpPostGenerateSchema,
  gbpPostPatchSchema,
} from "@/lib/validators/gbp";

const uuidSchema = z.string().uuid("Invalid post identifier.");

export async function POST(request: Request) {
  const context = await getAuthenticatedAdminContext();
  if (context.status === "unconfigured") {
    return NextResponse.json(
      { ok: false, error: "Database service unavailable." },
      { status: 503 },
    );
  }
  if (context.status === "suspended") {
    return NextResponse.json(
      { ok: false, error: "Your restaurant membership has been paused." },
      { status: 403 },
    );
  }
  if (context.status !== "ready") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }
  if (!canManageMenu(context.profile.role)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Only owners or managers can create Google post drafts.",
      },
      { status: 403 },
    );
  }

  const limit = await checkRateLimit({
    bucketKey: `gbp-post:tenant:${context.restaurant.id}`,
    windowSeconds: 60,
    maxHits: 20,
    adminSupabase: createAdminSupabaseClient(),
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests right now. Try in a minute." },
      { status: 429 },
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { ok: false, error: bodyResult.error },
      { status: bodyResult.status },
    );
  }

  const parsed = gbpPostGenerateSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid post input.",
      },
      { status: 400 },
    );
  }

  const supabase = await createServerSupabaseClient();
  let dishNames: string[] = [];
  if (supabase) {
    const { data: items } = await supabase
      .from("menu_items")
      .select("name")
      .eq("restaurant_id", context.restaurant.id)
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .limit(10);
    dishNames = (items ?? []).map((i) => i.name);
  }

  const generated = await generateGoogleBusinessPost({
    restaurantName: context.restaurant.name,
    areaHint: context.restaurant.description,
    dishNames,
    topicType: parsed.data.topicType,
    ctaType: parsed.data.ctaType,
    featuredDish: parsed.data.featuredDish,
    promoAngle: parsed.data.promoAngle,
    language: parsed.data.language,
  });

  let savedRecord: unknown = null;
  let persistenceAvailable = false;
  if (parsed.data.saveToQueue && supabase) {
    const status = parsed.data.scheduledFor ? "scheduled" : "draft";
    const { data: inserted, error: insertError } = await supabase
      .from("gbp_scheduled_posts" as never)
      .insert({
        restaurant_id: context.restaurant.id,
        topic_type: parsed.data.topicType,
        headline: generated.headline,
        summary: generated.summary,
        photo_idea: generated.photoIdea,
        cta_type: generated.ctaType,
        language: parsed.data.language,
        scheduled_for: parsed.data.scheduledFor ?? null,
        status,
      } as never)
      .select("*")
      .maybeSingle();

    if (!insertError) {
      persistenceAvailable = true;
      savedRecord = inserted ?? null;
    }
  }

  return NextResponse.json({
    ok: true,
    post: generated,
    savedRecord,
    saved: savedRecord !== null,
    persistenceAvailable,
  });
}

export async function PATCH(request: Request) {
  const context = await getAuthenticatedAdminContext();
  if (context.status === "suspended") {
    return NextResponse.json(
      { ok: false, error: "Your restaurant membership has been paused." },
      { status: 403 },
    );
  }
  if (context.status !== "ready") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }
  if (!canManageMenu(context.profile.role)) {
    return NextResponse.json(
      { ok: false, error: "Only owners or managers can update post status." },
      { status: 403 },
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 8_192);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { ok: false, error: bodyResult.error },
      { status: bodyResult.status },
    );
  }

  const parsed = gbpPostPatchSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid post update." },
      { status: 400 },
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Database unavailable." },
      { status: 503 },
    );
  }

  const { error } = await supabase
    .from("gbp_scheduled_posts" as never)
    .update({ status: parsed.data.status } as never)
    .eq("id", parsed.data.id)
    .eq("restaurant_id", context.restaurant.id);

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Failed to update post status." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const context = await getAuthenticatedAdminContext();
  if (context.status === "suspended") {
    return NextResponse.json(
      { ok: false, error: "Your restaurant membership has been paused." },
      { status: 403 },
    );
  }
  if (context.status !== "ready") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }
  if (!canManageMenu(context.profile.role)) {
    return NextResponse.json(
      { ok: false, error: "Only owners or managers can delete saved posts." },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(request.url);
  const idCheck = uuidSchema.safeParse(searchParams.get("id"));
  if (!idCheck.success) {
    return NextResponse.json(
      { ok: false, error: "Valid post id is required." },
      { status: 400 },
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Database unavailable." },
      { status: 503 },
    );
  }

  const { error } = await supabase
    .from("gbp_scheduled_posts" as never)
    .delete()
    .eq("id", idCheck.data)
    .eq("restaurant_id", context.restaurant.id);

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Failed to delete post." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
