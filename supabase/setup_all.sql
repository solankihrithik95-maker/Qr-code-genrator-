-- ==============================================================================
-- ALL-IN-ONE SUPABASE SETUP SCRIPT
-- Combines:
--   1. 001_initial_schema.sql
--   2. 002_rls_policies.sql
--   3. 003_storage_bucket.sql
--   4. seed_apnaa_thhikaanaa.sql (starter menu for /r/apnaa-thhikaanaa)
--
-- Paste this entire file into Supabase SQL Editor -> New Query -> Run.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. INITIAL SCHEMA & INDEXES
-- ------------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 80),
  logo_url text,
  description text CHECK (description IS NULL OR char_length(description) <= 240),
  google_review_url text NOT NULL CHECK (google_review_url ~* '^https://'),
  default_language text NOT NULL DEFAULT 'english' CHECK (default_language IN ('english', 'hindi', 'hinglish')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'manager', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.menu_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 60),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0)
);

CREATE TABLE IF NOT EXISTS public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.menu_categories(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  description text CHECK (description IS NULL OR char_length(description) <= 180),
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0)
);

CREATE TABLE IF NOT EXISTS public.review_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  selected_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  language text NOT NULL DEFAULT 'english' CHECK (language IN ('english', 'hindi', 'hinglish')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.review_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.review_sessions(id) ON DELETE CASCADE,
  draft_text text NOT NULL CHECK (char_length(trim(draft_text)) >= 1),
  style text NOT NULL DEFAULT 'natural' CHECK (style IN ('short', 'natural', 'detailed')),
  generation_source text NOT NULL DEFAULT 'fallback' CHECK (generation_source IN ('gemini', 'fallback')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.qr_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('qr_scan', 'review_copied', 'google_link_opened')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_restaurants_slug ON public.restaurants(slug);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_restaurant_id ON public.profiles(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_categories_restaurant_order ON public.menu_categories(restaurant_id, display_order);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_active_order ON public.menu_items(restaurant_id, is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON public.menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_review_sessions_restaurant_created ON public.review_sessions(restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_review_drafts_restaurant_created ON public.review_drafts(restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_review_drafts_session ON public.review_drafts(session_id);
CREATE INDEX IF NOT EXISTS idx_qr_events_restaurant_type_created ON public.qr_events(restaurant_id, event_type, created_at DESC);

-- ------------------------------------------------------------------------------
-- 2. RLS HELPER FUNCTIONS & POLICIES
-- ------------------------------------------------------------------------------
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

ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read restaurants" ON public.restaurants;
CREATE POLICY "Public can read restaurants"
  ON public.restaurants FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users without restaurant can insert" ON public.restaurants;
CREATE POLICY "Authenticated users without restaurant can insert"
  ON public.restaurants FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Owners can update own restaurant" ON public.restaurants;
CREATE POLICY "Owners can update own restaurant"
  ON public.restaurants FOR UPDATE TO authenticated
  USING (id = public.current_user_restaurant_id())
  WITH CHECK (id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Owners can delete own restaurant" ON public.restaurants;
CREATE POLICY "Owners can delete own restaurant"
  ON public.restaurants FOR DELETE TO authenticated
  USING (id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can create own profile once" ON public.profiles;
CREATE POLICY "Users can create own profile once"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Public can read menu categories" ON public.menu_categories;
CREATE POLICY "Public can read menu categories"
  ON public.menu_categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage own menu categories" ON public.menu_categories;
CREATE POLICY "Admins manage own menu categories"
  ON public.menu_categories FOR ALL TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id())
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Public can read active menu items and admins read all own" ON public.menu_items;
CREATE POLICY "Public can read active menu items and admins read all own"
  ON public.menu_items FOR SELECT
  USING (is_active = true OR restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Admins insert own menu items" ON public.menu_items;
CREATE POLICY "Admins insert own menu items"
  ON public.menu_items FOR INSERT TO authenticated
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Admins update own menu items" ON public.menu_items;
CREATE POLICY "Admins update own menu items"
  ON public.menu_items FOR UPDATE TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id())
  WITH CHECK (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Admins delete own menu items" ON public.menu_items;
CREATE POLICY "Admins delete own menu items"
  ON public.menu_items FOR DELETE TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Public can create review sessions for existing restaurants" ON public.review_sessions;
CREATE POLICY "Public can create review sessions for existing restaurants"
  ON public.review_sessions FOR INSERT TO anon, authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id));

DROP POLICY IF EXISTS "Admins read own review sessions" ON public.review_sessions;
CREATE POLICY "Admins read own review sessions"
  ON public.review_sessions FOR SELECT TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Public can create review drafts for valid sessions" ON public.review_drafts;
CREATE POLICY "Public can create review drafts for valid sessions"
  ON public.review_drafts FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.review_sessions s
      WHERE s.id = session_id AND s.restaurant_id = restaurant_id
    )
  );

DROP POLICY IF EXISTS "Admins read own review drafts" ON public.review_drafts;
CREATE POLICY "Admins read own review drafts"
  ON public.review_drafts FOR SELECT TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

DROP POLICY IF EXISTS "Public can log qr events for existing restaurants" ON public.qr_events;
CREATE POLICY "Public can log qr events for existing restaurants"
  ON public.qr_events FOR INSERT TO anon, authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id));

DROP POLICY IF EXISTS "Admins read own qr events" ON public.qr_events;
CREATE POLICY "Admins read own qr events"
  ON public.qr_events FOR SELECT TO authenticated
  USING (restaurant_id = public.current_user_restaurant_id());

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

-- ------------------------------------------------------------------------------
-- 3. STORAGE BUCKET (restaurant-assets)
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'restaurant-assets',
  'restaurant-assets',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read restaurant assets" ON storage.objects;
CREATE POLICY "Public read restaurant assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'restaurant-assets');

DROP POLICY IF EXISTS "Restaurant admins upload own assets" ON storage.objects;
CREATE POLICY "Restaurant admins upload own assets"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
  );

DROP POLICY IF EXISTS "Restaurant admins update own assets" ON storage.objects;
CREATE POLICY "Restaurant admins update own assets"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
  )
  WITH CHECK (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
  );

DROP POLICY IF EXISTS "Restaurant admins delete own assets" ON storage.objects;
CREATE POLICY "Restaurant admins delete own assets"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
  );

-- ------------------------------------------------------------------------------
-- 4. STARTER SEED FOR APNAA THHIKAANAA (/r/apnaa-thhikaanaa)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_restaurant_id uuid;
  v_cat_south uuid;
  v_cat_pav_bhaji uuid;
  v_cat_chinese uuid;
  v_cat_beverages uuid;
BEGIN
  INSERT INTO public.restaurants (
    name,
    slug,
    description,
    google_review_url,
    default_language
  )
  VALUES (
    'Apnaa Thhikaanaa',
    'apnaa-thhikaanaa',
    'Pure Veg South Indian, Mumbai Pav Bhaji & Indo-Chinese • SV Road, Dahisar East',
    'https://www.google.com/maps/search/?api=1&query=Apnaa+Thhikaanaa+SV+Road+Dahisar+East+Mumbai',
    'hinglish'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_restaurant_id
  FROM public.restaurants
  WHERE slug = 'apnaa-thhikaanaa';

  IF NOT EXISTS (
    SELECT 1 FROM public.menu_categories WHERE restaurant_id = v_restaurant_id
  ) THEN
    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'South Indian Specials', 1)
    RETURNING id INTO v_cat_south;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Pav Bhaji & Fast Food', 2)
    RETURNING id INTO v_cat_pav_bhaji;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Indo-Chinese', 3)
    RETURNING id INTO v_cat_chinese;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Beverages & Desserts', 4)
    RETURNING id INTO v_cat_beverages;

    INSERT INTO public.menu_items (restaurant_id, category_id, name, description, is_active, display_order)
    VALUES
      (v_restaurant_id, v_cat_south, 'Masala Dosa', 'Crisp golden dosa stuffed with spiced potato bhaji, served with sambar & chutneys', true, 1),
      (v_restaurant_id, v_cat_south, 'Mysore Masala Dosa', 'Fiery red chutney spread inside a crisp dosa with potato masala', true, 2),
      (v_restaurant_id, v_cat_south, 'Idli Vada Sambar', 'Steamed soft idlis paired with crispy medu vada and piping hot sambar', true, 3),
      (v_restaurant_id, v_cat_south, 'Onion Tomato Uttapam', 'Thick savory pancake topped with caramelized onions, tomatoes, and coriander', true, 4),
      (v_restaurant_id, v_cat_south, 'Manchurian Dosa', 'Street-style fusion dosa tossed with crispy veg manchurian and sauces', true, 5),

      (v_restaurant_id, v_cat_pav_bhaji, 'Butter Pav Bhaji', 'Classic Mumbai-style mashed vegetable bhaji topped with butter and toasted pav', true, 1),
      (v_restaurant_id, v_cat_pav_bhaji, 'Masala Pav', 'Toasted pav tossed on the tawa with spiced onion-tomato masala', true, 2),
      (v_restaurant_id, v_cat_pav_bhaji, 'Tawa Pulao', 'Fragrant spiced basmati rice tossed on the pav bhaji tawa with fresh veggies', true, 3),

      (v_restaurant_id, v_cat_chinese, 'Paneer Chilly', 'Wok-tossed cottage cheese cubes with bell peppers, garlic, and soy-chilli glaze', true, 1),
      (v_restaurant_id, v_cat_chinese, 'Veg Manchurian', 'Crispy vegetable balls simmered in savory garlic-soy gravy or dry toss', true, 2),
      (v_restaurant_id, v_cat_chinese, 'Schezwan Fried Rice', 'Smoky wok-tossed rice with house-style spicy schezwan sauce', true, 3),

      (v_restaurant_id, v_cat_beverages, 'Filter Coffee', 'Aromatic South Indian filter coffee served frothy and hot', true, 1),
      (v_restaurant_id, v_cat_beverages, 'Masala Chaas', 'Chilled spiced buttermilk with roasted cumin and mint', true, 2);
  END IF;
END $$;
