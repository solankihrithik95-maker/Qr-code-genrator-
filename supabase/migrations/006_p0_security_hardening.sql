-- ==============================================================================
-- P0 Security Hardening Migration (Run cleanly after 001..004; 005 remains optional)
-- Fixes:
--   1. Prevents authenticated users from mutating profiles.restaurant_id / role
--   2. Locks restaurant INSERT/DELETE to trusted server onboarding RPC
--   3. Enforces profile.is_active suspension and owner/manager role separation
--   4. Revokes anonymous direct table INSERTs (moves public writes to service_role APIs)
--   5. Adds server-only atomic rate-limit storage & RPC for multi-instance protection
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Pre-deploy verification query (run manually in SQL Editor before migrating
-- if suspicious accounts exist):
--   SELECT p.user_id, p.restaurant_id, p.role, p.created_at
--   FROM public.profiles p
--   ORDER BY p.created_at DESC;
-- ------------------------------------------------------------------------------

-- 1. Support member suspension cleanly on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- 2. Tenant resolution & role helpers require an active membership
CREATE OR REPLACE FUNCTION public.current_user_restaurant_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT restaurant_id
  FROM public.profiles
  WHERE user_id = auth.uid()
    AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE user_id = auth.uid()
    AND is_active = true
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.current_user_restaurant_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_restaurant_id() TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;

-- 3. Harden atomic onboarding RPC
CREATE OR REPLACE FUNCTION public.create_restaurant_for_current_user(
  p_name text,
  p_slug text,
  p_google_review_url text,
  p_default_language text DEFAULT 'english',
  p_description text DEFAULT NULL
)
RETURNS public.restaurants
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_has_profile boolean;
  v_restaurant public.restaurants;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a restaurant.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = v_user_id
  ) INTO v_has_profile;

  IF v_has_profile THEN
    RAISE EXCEPTION 'This account already has a restaurant membership.';
  END IF;

  IF p_google_review_url IS NULL OR trim(p_google_review_url) !~* '^https://' THEN
    RAISE EXCEPTION 'Google Review URL must start with https://';
  END IF;

  INSERT INTO public.restaurants (
    name,
    slug,
    google_review_url,
    default_language,
    description
  )
  VALUES (
    trim(p_name),
    lower(trim(p_slug)),
    trim(p_google_review_url),
    COALESCE(p_default_language, 'english'),
    NULLIF(trim(COALESCE(p_description, '')), '')
  )
  RETURNING * INTO v_restaurant;

  INSERT INTO public.profiles (user_id, restaurant_id, role, is_active)
  VALUES (v_user_id, v_restaurant.id, 'owner', true);

  RETURN v_restaurant;
END;
$$;

REVOKE ALL ON FUNCTION public.create_restaurant_for_current_user(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_restaurant_for_current_user(text, text, text, text, text) TO authenticated, service_role;

-- 4. Lock profiles against direct client INSERT / UPDATE / DELETE
DROP POLICY IF EXISTS "Users can create own profile once" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;

-- 5. Lock restaurants against direct client INSERT / DELETE & require owner role for UPDATE
DROP POLICY IF EXISTS "Authenticated users without restaurant can insert" ON public.restaurants;
DROP POLICY IF EXISTS "Owners can delete own restaurant" ON public.restaurants;
DROP POLICY IF EXISTS "Owners can update own restaurant" ON public.restaurants;

CREATE POLICY "Owners can update own restaurant"
  ON public.restaurants
  FOR UPDATE
  TO authenticated
  USING (
    id = public.current_user_restaurant_id()
    AND public.current_user_role() = 'owner'
  )
  WITH CHECK (
    id = public.current_user_restaurant_id()
    AND public.current_user_role() = 'owner'
  );

REVOKE INSERT, DELETE ON public.restaurants FROM anon, authenticated;

-- 6. Enforce owner/manager role capabilities on menu mutations & asset storage
DROP POLICY IF EXISTS "Admins manage own menu categories" ON public.menu_categories;
CREATE POLICY "Admins read own menu categories"
  ON public.menu_categories
  FOR SELECT
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

CREATE POLICY "Managers write own menu categories"
  ON public.menu_categories
  FOR INSERT
  TO authenticated
  WITH CHECK (
    restaurant_id = public.current_user_restaurant_id()
    AND public.current_user_role() IN ('owner', 'manager')
  );

CREATE POLICY "Managers update own menu categories"
  ON public.menu_categories
  FOR UPDATE
  TO authenticated
  USING (
    restaurant_id = public.current_user_restaurant_id()
    AND public.current_user_role() IN ('owner', 'manager')
  )
  WITH CHECK (
    restaurant_id = public.current_user_restaurant_id()
    AND public.current_user_role() IN ('owner', 'manager')
  );

CREATE POLICY "Managers delete own menu categories"
  ON public.menu_categories
  FOR DELETE
  TO authenticated
  USING (
    restaurant_id = public.current_user_restaurant_id()
    AND public.current_user_role() IN ('owner', 'manager')
  );

DROP POLICY IF EXISTS "Admins insert own menu items" ON public.menu_items;
CREATE POLICY "Admins insert own menu items"
  ON public.menu_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    restaurant_id = public.current_user_restaurant_id()
    AND public.current_user_role() IN ('owner', 'manager')
  );

DROP POLICY IF EXISTS "Admins update own menu items" ON public.menu_items;
CREATE POLICY "Admins update own menu items"
  ON public.menu_items
  FOR UPDATE
  TO authenticated
  USING (
    restaurant_id = public.current_user_restaurant_id()
    AND public.current_user_role() IN ('owner', 'manager')
  )
  WITH CHECK (
    restaurant_id = public.current_user_restaurant_id()
    AND public.current_user_role() IN ('owner', 'manager')
  );

DROP POLICY IF EXISTS "Admins delete own menu items" ON public.menu_items;
CREATE POLICY "Admins delete own menu items"
  ON public.menu_items
  FOR DELETE
  TO authenticated
  USING (
    restaurant_id = public.current_user_restaurant_id()
    AND public.current_user_role() IN ('owner', 'manager')
  );

-- Storage bucket policies tightened with manager/owner role check
DROP POLICY IF EXISTS "Restaurant admins upload own assets" ON storage.objects;
CREATE POLICY "Restaurant admins upload own assets"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
    AND public.current_user_role() IN ('owner', 'manager')
  );

DROP POLICY IF EXISTS "Restaurant admins update own assets" ON storage.objects;
CREATE POLICY "Restaurant admins update own assets"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
    AND public.current_user_role() IN ('owner', 'manager')
  )
  WITH CHECK (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
    AND public.current_user_role() IN ('owner', 'manager')
  );

DROP POLICY IF EXISTS "Restaurant admins delete own assets" ON storage.objects;
CREATE POLICY "Restaurant admins delete own assets"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
    AND public.current_user_role() IN ('owner', 'manager')
  );

-- Conditionally enforce manager/owner write rules on 005 GBP tables if present
DO $$
BEGIN
  IF to_regclass('public.gbp_connections') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins manage own gbp_connections" ON public.gbp_connections';
    EXECUTE 'CREATE POLICY "Admins read own gbp_connections" ON public.gbp_connections FOR SELECT TO authenticated USING (restaurant_id = public.current_user_restaurant_id())';
    EXECUTE 'CREATE POLICY "Owners write own gbp_connections" ON public.gbp_connections FOR ALL TO authenticated USING (restaurant_id = public.current_user_restaurant_id() AND public.current_user_role() = ''owner'') WITH CHECK (restaurant_id = public.current_user_restaurant_id() AND public.current_user_role() = ''owner'')';
  END IF;

  IF to_regclass('public.gbp_reply_drafts') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins manage own gbp_reply_drafts" ON public.gbp_reply_drafts';
    EXECUTE 'CREATE POLICY "Admins read own gbp_reply_drafts" ON public.gbp_reply_drafts FOR SELECT TO authenticated USING (restaurant_id = public.current_user_restaurant_id())';
    EXECUTE 'CREATE POLICY "Managers write own gbp_reply_drafts" ON public.gbp_reply_drafts FOR ALL TO authenticated USING (restaurant_id = public.current_user_restaurant_id() AND public.current_user_role() IN (''owner'', ''manager'')) WITH CHECK (restaurant_id = public.current_user_restaurant_id() AND public.current_user_role() IN (''owner'', ''manager''))';
  END IF;

  IF to_regclass('public.gbp_scheduled_posts') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins manage own gbp_scheduled_posts" ON public.gbp_scheduled_posts';
    EXECUTE 'CREATE POLICY "Admins read own gbp_scheduled_posts" ON public.gbp_scheduled_posts FOR SELECT TO authenticated USING (restaurant_id = public.current_user_restaurant_id())';
    EXECUTE 'CREATE POLICY "Managers write own gbp_scheduled_posts" ON public.gbp_scheduled_posts FOR ALL TO authenticated USING (restaurant_id = public.current_user_restaurant_id() AND public.current_user_role() IN (''owner'', ''manager'')) WITH CHECK (restaurant_id = public.current_user_restaurant_id() AND public.current_user_role() IN (''owner'', ''manager''))';
  END IF;
END $$;

-- 7. Revoke direct anonymous/authenticated writes to telemetry & draft tables
-- Deploy server code using SUPABASE_SERVICE_ROLE_KEY before running this step.
DROP POLICY IF EXISTS "Public can create review sessions for existing restaurants" ON public.review_sessions;
DROP POLICY IF EXISTS "Public can create review drafts for valid sessions" ON public.review_drafts;
DROP POLICY IF EXISTS "Public can log qr events for existing restaurants" ON public.qr_events;

REVOKE INSERT, UPDATE, DELETE ON
  public.review_sessions,
  public.review_drafts,
  public.qr_events
FROM anon, authenticated;

-- 8. Private server-only atomic rate-limit counter table & RPC
CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  bucket_key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  hit_count integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.api_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.api_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_bucket_key text,
  p_window_seconds integer,
  p_max_hits integer
)
RETURNS TABLE(allowed boolean, current_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_window interval;
  v_count integer;
BEGIN
  IF p_window_seconds < 1 OR p_max_hits < 1 THEN
    RETURN QUERY SELECT false, 0;
    RETURN;
  END IF;

  v_window := make_interval(secs => p_window_seconds);

  INSERT INTO public.api_rate_limits AS rl (bucket_key, window_start, hit_count, updated_at)
  VALUES (p_bucket_key, v_now, 1, v_now)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    hit_count = CASE
      WHEN rl.window_start + v_window <= v_now THEN 1
      ELSE rl.hit_count + 1
    END,
    window_start = CASE
      WHEN rl.window_start + v_window <= v_now THEN v_now
      ELSE rl.window_start
    END,
    updated_at = v_now
  RETURNING rl.hit_count INTO v_count;

  -- Opportunistic lightweight cleanup of expired buckets (~2% of calls)
  IF random() < 0.02 THEN
    DELETE FROM public.api_rate_limits
    WHERE updated_at < v_now - interval '2 days';
  END IF;

  RETURN QUERY SELECT (v_count <= p_max_hits), v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text, integer, integer) TO service_role;
