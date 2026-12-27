-- ==============================================================================
-- P1 Placement Attribution, Pause/Resume Lifecycle & Bounded SQL Analytics
-- Run after 006_p0_security_hardening.sql (005 remains optional).
-- ==============================================================================

-- 1. Outlet public visibility / reversible pause controls
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS public_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS paused_at timestamptz,
  ADD COLUMN IF NOT EXISTS paused_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Replace public read policies so paused outlets hide menu/profile from anon
DROP POLICY IF EXISTS "Public can read restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Public can read enabled restaurants and admins read own" ON public.restaurants;
CREATE POLICY "Public can read enabled restaurants and admins read own"
  ON public.restaurants
  FOR SELECT
  USING (
    public_enabled = true
    OR id = public.current_user_restaurant_id()
  );

DROP POLICY IF EXISTS "Public can read menu categories" ON public.menu_categories;
CREATE POLICY "Public can read enabled menu categories"
  ON public.menu_categories
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.restaurants r
      WHERE r.id = restaurant_id AND r.public_enabled = true
    )
    OR restaurant_id = public.current_user_restaurant_id()
  );

DROP POLICY IF EXISTS "Public can read active menu items and admins read all own" ON public.menu_items;
CREATE POLICY "Public can read active menu items and admins read all own"
  ON public.menu_items
  FOR SELECT
  USING (
    (
      is_active = true
      AND EXISTS (
        SELECT 1
        FROM public.restaurants r
        WHERE r.id = restaurant_id AND r.public_enabled = true
      )
    )
    OR restaurant_id = public.current_user_restaurant_id()
  );

-- 2. Placement source, flow mode, and idempotent client event key on qr_events
ALTER TABLE public.qr_events
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS flow_mode text,
  ADD COLUMN IF NOT EXISTS client_event_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'qr_events_source_check'
  ) THEN
    ALTER TABLE public.qr_events
      ADD CONSTRAINT qr_events_source_check
      CHECK (source IN ('counter', 'table', 'receipt', 'unknown'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'qr_events_flow_mode_check'
  ) THEN
    ALTER TABLE public.qr_events
      ADD CONSTRAINT qr_events_flow_mode_check
      CHECK (flow_mode IS NULL OR flow_mode IN ('direct', 'assisted'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_qr_events_restaurant_client_event
  ON public.qr_events(restaurant_id, client_event_id)
  WHERE client_event_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_qr_events_restaurant_source_created
  ON public.qr_events(restaurant_id, source, event_type, created_at DESC);

-- 3. Date-bounded SQL analytics summary RPC (avoids client 5,000-row truncation)
CREATE OR REPLACE FUNCTION public.get_restaurant_analytics_summary(
  p_start timestamptz DEFAULT NULL,
  p_end timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_restaurant_id uuid;
  v_start timestamptz;
  v_end timestamptz;
  v_result jsonb;
BEGIN
  v_restaurant_id := public.current_user_restaurant_id();
  IF v_restaurant_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to read restaurant analytics.';
  END IF;

  v_start := COALESCE(
    p_start,
    date_trunc('month', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'
  );
  v_end := COALESCE(p_end, now());

  WITH ev AS (
    SELECT event_type, source, flow_mode
    FROM public.qr_events
    WHERE restaurant_id = v_restaurant_id
      AND created_at >= v_start
      AND created_at <= v_end
  ),
  sess AS (
    SELECT count(*)::int AS total_sessions
    FROM public.review_sessions
    WHERE restaurant_id = v_restaurant_id
      AND created_at >= v_start
      AND created_at <= v_end
  ),
  dr AS (
    SELECT count(*)::int AS total_drafts
    FROM public.review_drafts
    WHERE restaurant_id = v_restaurant_id
      AND created_at >= v_start
      AND created_at <= v_end
  ),
  src_rows AS (
    SELECT
      s.src AS source,
      count(*) FILTER (WHERE ev.event_type = 'qr_scan')::int AS scans,
      count(*) FILTER (WHERE ev.event_type = 'review_copied')::int AS copied,
      count(*) FILTER (
        WHERE ev.event_type = 'google_link_opened' AND ev.flow_mode = 'direct'
      )::int AS direct_google_clicks,
      count(*) FILTER (
        WHERE ev.event_type = 'google_link_opened' AND ev.flow_mode = 'assisted'
      )::int AS assisted_google_clicks,
      count(*) FILTER (WHERE ev.event_type = 'google_link_opened')::int AS total_google_clicks
    FROM (VALUES ('counter'), ('table'), ('receipt'), ('unknown')) AS s(src)
    LEFT JOIN ev ON ev.source = s.src
    GROUP BY s.src
  )
  SELECT jsonb_build_object(
    'windowStart', v_start,
    'windowEnd', v_end,
    'totalScans', COALESCE((SELECT count(*)::int FROM ev WHERE event_type = 'qr_scan'), 0),
    'totalCopied', COALESCE((SELECT count(*)::int FROM ev WHERE event_type = 'review_copied'), 0),
    'totalGoogleClicks', COALESCE((SELECT count(*)::int FROM ev WHERE event_type = 'google_link_opened'), 0),
    'directGoogleClicks', COALESCE((SELECT count(*)::int FROM ev WHERE event_type = 'google_link_opened' AND flow_mode = 'direct'), 0),
    'assistedGoogleClicks', COALESCE((SELECT count(*)::int FROM ev WHERE event_type = 'google_link_opened' AND flow_mode = 'assisted'), 0),
    'legacyGoogleClicks', COALESCE((SELECT count(*)::int FROM ev WHERE event_type = 'google_link_opened' AND flow_mode IS NULL), 0),
    'totalSessions', (SELECT total_sessions FROM sess),
    'totalDrafts', (SELECT total_drafts FROM dr),
    'sourceBreakdown', COALESCE((SELECT jsonb_agg(row_to_json(src_rows)) FROM src_rows), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_restaurant_analytics_summary(timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_restaurant_analytics_summary(timestamptz, timestamptz) TO authenticated, service_role;
