-- ==============================================================================
-- Phase 2: Row Level Security (RLS), Helper Functions, and Onboarding RPC
-- ==============================================================================

-- Helper: Returns the restaurant_id assigned to the currently authenticated user.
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
  LIMIT 1;
$$;

-- Atomic onboarding RPC: Creates a restaurant + owner profile in one transaction.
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
  v_existing_restaurant_id uuid;
  v_restaurant public.restaurants;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a restaurant.';
  END IF;

  SELECT restaurant_id INTO v_existing_restaurant_id
  FROM public.profiles
  WHERE user_id = v_user_id;

  IF v_existing_restaurant_id IS NOT NULL THEN
    RAISE EXCEPTION 'This account already manages a restaurant.';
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

  INSERT INTO public.profiles (user_id, restaurant_id, role)
  VALUES (v_user_id, v_restaurant.id, 'owner');

  RETURN v_restaurant;
END;
$$;

REVOKE ALL ON FUNCTION public.create_restaurant_for_current_user(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_restaurant_for_current_user(text, text, text, text, text) TO authenticated;

-- Enable RLS across all tables
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_events ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- restaurants policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read restaurants" ON public.restaurants;
CREATE POLICY "Public can read restaurants"
  ON public.restaurants
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users without restaurant can insert" ON public.restaurants;
CREATE POLICY "Authenticated users without restaurant can insert"
  ON public.restaurants
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can update own restaurant" ON public.restaurants;
CREATE POLICY "Owners can update own restaurant"
  ON public.restaurants
  FOR UPDATE
  TO authenticated
  USING (id = public.current_user_restaurant_id())
  WITH CHECK (id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Owners can delete own restaurant" ON public.restaurants;
CREATE POLICY "Owners can delete own restaurant"
  ON public.restaurants
  FOR DELETE
  TO authenticated
  USING (id = public.current_user_restaurant_id());

-- ------------------------------------------------------------------------------
-- profiles policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can create own profile once" ON public.profiles;
CREATE POLICY "Users can create own profile once"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- menu_categories policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read menu categories" ON public.menu_categories;
CREATE POLICY "Public can read menu categories"
  ON public.menu_categories
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins manage own menu categories" ON public.menu_categories;
CREATE POLICY "Admins manage own menu categories"
  ON public.menu_categories
  FOR ALL
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id())
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

-- ------------------------------------------------------------------------------
-- menu_items policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read active menu items and admins read all own" ON public.menu_items;
CREATE POLICY "Public can read active menu items and admins read all own"
  ON public.menu_items
  FOR SELECT
  USING (
    is_active = true
    OR restaurant_id = public.current_user_restaurant_id()
  );

DROP POLICY IF EXISTS "Admins insert own menu items" ON public.menu_items;
CREATE POLICY "Admins insert own menu items"
  ON public.menu_items
  FOR INSERT
  TO authenticated
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Admins update own menu items" ON public.menu_items;
CREATE POLICY "Admins update own menu items"
  ON public.menu_items
  FOR UPDATE
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id())
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Admins delete own menu items" ON public.menu_items;
CREATE POLICY "Admins delete own menu items"
  ON public.menu_items
  FOR DELETE
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

-- ------------------------------------------------------------------------------
-- review_sessions policies (anonymous insert, admin-only read)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can create review sessions for existing restaurants" ON public.review_sessions;
CREATE POLICY "Public can create review sessions for existing restaurants"
  ON public.review_sessions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id
    )
  );

DROP POLICY IF EXISTS "Admins read own review sessions" ON public.review_sessions;
CREATE POLICY "Admins read own review sessions"
  ON public.review_sessions
  FOR SELECT
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

-- ------------------------------------------------------------------------------
-- review_drafts policies (anonymous insert tied to valid session, admin-only read)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can create review drafts for valid sessions" ON public.review_drafts;
CREATE POLICY "Public can create review drafts for valid sessions"
  ON public.review_drafts
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.review_sessions s
      WHERE s.id = session_id AND s.restaurant_id = restaurant_id
    )
  );

DROP POLICY IF EXISTS "Admins read own review drafts" ON public.review_drafts;
CREATE POLICY "Admins read own review drafts"
  ON public.review_drafts
  FOR SELECT
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

-- ------------------------------------------------------------------------------
-- qr_events policies (anonymous insert, admin-only read)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can log qr events for existing restaurants" ON public.qr_events;
CREATE POLICY "Public can log qr events for existing restaurants"
  ON public.qr_events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id
    )
  );

DROP POLICY IF EXISTS "Admins read own qr events" ON public.qr_events;
CREATE POLICY "Admins read own qr events"
  ON public.qr_events
  FOR SELECT
  TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

-- Ensure PostgreSQL schema & table privileges are granted (RLS still enforces row access)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.restaurants, public.menu_categories, public.menu_items TO anon;
GRANT INSERT ON public.review_sessions, public.review_drafts, public.qr_events TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.restaurants,
  public.profiles,
  public.menu_categories,
  public.menu_items,
  public.review_sessions,
  public.review_drafts,
  public.qr_events
TO authenticated;
