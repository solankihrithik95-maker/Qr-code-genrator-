-- ==============================================================================
-- P2 / Branded Menu Experience: Per-Outlet Themes, Dish Prices & Outlet Metadata
-- Run after 007_p1_placement_and_pause.sql.
-- ==============================================================================

-- 1. Restaurant branding, theme preset, hours, phone, address & trust badges
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS theme_preset text NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS theme_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS timings text,
  ADD COLUMN IF NOT EXISTS highlights_badges text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS footer_notes text[] NOT NULL DEFAULT '{}'::text[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'restaurants_theme_preset_check'
  ) THEN
    ALTER TABLE public.restaurants
      ADD CONSTRAINT restaurants_theme_preset_check
      CHECK (theme_preset IN ('default', 'mustard_green', 'espresso_gold', 'royal_maroon', 'botanical_mint'));
  END IF;
END $$;

-- 2. Menu item prices, dietary indicators (Pure Veg / Jain / Egg / Non-Veg) & popular tags
ALTER TABLE public.menu_items
  ADD COLUMN IF NOT EXISTS price_label text,
  ADD COLUMN IF NOT EXISTS dietary_tag text,
  ADD COLUMN IF NOT EXISTS is_popular boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'menu_items_dietary_tag_check'
  ) THEN
    ALTER TABLE public.menu_items
      ADD CONSTRAINT menu_items_dietary_tag_check
      CHECK (dietary_tag IS NULL OR dietary_tag IN ('veg', 'jain', 'egg', 'non_veg', 'none'));
  END IF;
END $$;
