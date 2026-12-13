import { NextResponse } from "next/server";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { generateGoogleBusinessPost } from "@/lib/ai/gbp";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  gbpPostGenerateSchema,
  gbpPostPatchSchema,
} from "@/lib/validators/gbp";

export async function POST(request: Request) {
  const context = await getAuthenticatedAdminContext();
  if (context.status === "unconfigured") {
    return NextResponse.json(
      { ok: false, error: "Database service unavailable." },
      { status: 503 },
    );
  }
  if (context.status !== "ready") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = gbpPostGenerateSchema.safeParse(rawBody);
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
  if (parsed.data.saveToQueue && supabase) {
    const status = parsed.data.scheduledFor ? "scheduled" : "draft";
    const { data: inserted } = await supabase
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

    savedRecord = inserted ?? null;
  }

  return NextResponse.json({
    ok: true,
    post: generated,
    savedRecord,
  });
}

export async function PATCH(request: Request) {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = gbpPostPatchSchema.safeParse(rawBody);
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
  if (context.status !== "ready") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Post id is required." },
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
    .eq("id", id)
    .eq("restaurant_id", context.restaurant.id);

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Failed to delete post." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
