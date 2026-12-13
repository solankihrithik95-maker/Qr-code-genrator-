-- ==============================================================================
-- Phase 1 (GBP Automation Readiness): Reply Studio, Post Scheduler & OAuth Tables
-- ==============================================================================

-- 1. Google Business Profile OAuth Connection Metadata (Phase 2 Autopilot ready)
CREATE TABLE IF NOT EXISTS public.gbp_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL UNIQUE REFERENCES public.restaurants(id) ON DELETE CASCADE,
  google_account_name text,
  location_resource_name text,
  location_title text,
  auto_reply_enabled boolean NOT NULL DEFAULT false,
  auto_reply_min_rating integer NOT NULL DEFAULT 4 CHECK (auto_reply_min_rating BETWEEN 1 AND 5),
  status text NOT NULL DEFAULT 'pending_oauth' CHECK (status IN ('pending_oauth', 'connected', 'disconnected', 'error')),
  connected_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Saved AI Review Reply Drafts & History
CREATE TABLE IF NOT EXISTS public.gbp_reply_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_review text NOT NULL CHECK (char_length(trim(customer_review)) >= 2),
  rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  tone text NOT NULL DEFAULT 'warm' CHECK (tone IN ('warm', 'seo', 'recovery')),
  language text NOT NULL DEFAULT 'english' CHECK (language IN ('english', 'hindi', 'hinglish')),
  reply_text text NOT NULL CHECK (char_length(trim(reply_text)) >= 1),
  generation_source text NOT NULL DEFAULT 'fallback' CHECK (generation_source IN ('gemini', 'fallback')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Scheduled Google Business Profile Posts
CREATE TABLE IF NOT EXISTS public.gbp_scheduled_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  topic_type text NOT NULL DEFAULT 'STANDARD' CHECK (topic_type IN ('STANDARD', 'OFFER', 'EVENT')),
  headline text NOT NULL CHECK (char_length(trim(headline)) >= 2),
  summary text NOT NULL CHECK (char_length(trim(summary)) >= 5),
  photo_idea text,
  cta_type text NOT NULL DEFAULT 'LEARN_MORE' CHECK (cta_type IN ('ORDER', 'CALL', 'LEARN_MORE')),
  language text NOT NULL DEFAULT 'english' CHECK (language IN ('english', 'hindi', 'hinglish')),
  scheduled_for timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published')),
  external_post_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gbp_reply_drafts_restaurant_created ON public.gbp_reply_drafts(restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gbp_scheduled_posts_restaurant_created ON public.gbp_scheduled_posts(restaurant_id, created_at DESC);

ALTER TABLE public.gbp_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gbp_reply_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gbp_scheduled_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage own gbp_connections" ON public.gbp_connections;
CREATE POLICY "Admins manage own gbp_connections"
  ON public.gbp_connections
  FOR ALL
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id())
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Admins manage own gbp_reply_drafts" ON public.gbp_reply_drafts;
CREATE POLICY "Admins manage own gbp_reply_drafts"
  ON public.gbp_reply_drafts
  FOR ALL
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id())
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Admins manage own gbp_scheduled_posts" ON public.gbp_scheduled_posts;
CREATE POLICY "Admins manage own gbp_scheduled_posts"
  ON public.gbp_scheduled_posts
  FOR ALL
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id())
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.gbp_connections,
  public.gbp_reply_drafts,
  public.gbp_scheduled_posts
TO authenticated, service_role;
