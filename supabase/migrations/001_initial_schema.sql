-- ==============================================================================
-- Phase 2: Initial Multi-Tenant Schema for QR-Based AI Google Review Assistant
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Restaurants (Tenant root)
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

-- 2. Restaurant Admin Profiles (Maps Supabase auth.users -> restaurants)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'manager', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Menu Categories
CREATE TABLE IF NOT EXISTS public.menu_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 60),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0)
);

-- 4. Menu Items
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

-- 5. Review Sessions (Anonymous diner sessions - zero PII)
CREATE TABLE IF NOT EXISTS public.review_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  selected_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  language text NOT NULL DEFAULT 'english' CHECK (language IN ('english', 'hindi', 'hinglish')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Review Drafts
CREATE TABLE IF NOT EXISTS public.review_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.review_sessions(id) ON DELETE CASCADE,
  draft_text text NOT NULL CHECK (char_length(trim(draft_text)) >= 1),
  style text NOT NULL DEFAULT 'natural' CHECK (style IN ('short', 'natural', 'detailed')),
  generation_source text NOT NULL DEFAULT 'fallback' CHECK (generation_source IN ('gemini', 'fallback')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. QR Events (Tracks scans, copy clicks, and Google review link opens)
CREATE TABLE IF NOT EXISTS public.qr_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('qr_scan', 'review_copied', 'google_link_opened')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Performance & Tenant Indexes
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
