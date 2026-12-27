import { NextResponse } from "next/server";
import {
  canManageMenu,
  getAuthenticatedAdminContext,
} from "@/lib/auth/restaurant-context";
import { generateOwnerReviewReply } from "@/lib/ai/gbp";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { readBoundedJsonBody } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { gbpReplyRequestSchema } from "@/lib/validators/gbp";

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
        error: "Only owners or managers can draft Google review replies.",
      },
      { status: 403 },
    );
  }

  const limit = await checkRateLimit({
    bucketKey: `gbp-reply:tenant:${context.restaurant.id}`,
    windowSeconds: 60,
    maxHits: 20,
    adminSupabase: createAdminSupabaseClient(),
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many reply drafts right now. Try in a minute." },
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

  const parsed = gbpReplyRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid reply input.",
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

  const { replyText, generationSource } = await generateOwnerReviewReply({
    restaurantName: context.restaurant.name,
    areaHint: context.restaurant.description,
    dishNames,
    customerReview: parsed.data.customerReview,
    rating: parsed.data.rating,
    tone: parsed.data.tone,
    language: parsed.data.language,
  });

  // Explicitly report whether optional 005 history persistence succeeded
  let savedId: string | null = null;
  let persistenceAvailable = false;
  if (supabase) {
    const { data: inserted, error: insertError } = await supabase
      .from("gbp_reply_drafts" as never)
      .insert({
        restaurant_id: context.restaurant.id,
        customer_review: parsed.data.customerReview,
        rating: parsed.data.rating,
        tone: parsed.data.tone,
        language: parsed.data.language,
        reply_text: replyText,
        generation_source: generationSource,
      } as never)
      .select("id")
      .maybeSingle();

    if (!insertError) {
      persistenceAvailable = true;
      savedId = (inserted as { id?: string } | null)?.id ?? null;
    }
  }

  return NextResponse.json({
    ok: true,
    replyText,
    generationSource,
    savedId,
    saved: savedId !== null,
    persistenceAvailable,
  });
}
