import { NextResponse } from "next/server";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { generateOwnerReviewReply } from "@/lib/ai/gbp";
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

  const parsed = gbpReplyRequestSchema.safeParse(rawBody);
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

  // Gracefully persist reply history if migration 005 has been applied
  let savedId: string | null = null;
  if (supabase) {
    const { data: inserted } = await supabase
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

    savedId = (inserted as { id?: string } | null)?.id ?? null;
  }

  return NextResponse.json({
    ok: true,
    replyText,
    generationSource,
    savedId,
  });
}
