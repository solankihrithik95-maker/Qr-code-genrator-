-- ==============================================================================
-- Phase 2: Supabase Storage Bucket for Restaurant Logos & Dish Photos
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'restaurant-assets',
  'restaurant-assets',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for logos and dish images
DROP POLICY IF EXISTS "Public read restaurant assets" ON storage.objects;
CREATE POLICY "Public read restaurant assets"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'restaurant-assets');

-- Tenant-isolated uploads: objects must live inside <restaurant_id>/...
DROP POLICY IF EXISTS "Restaurant admins upload own assets" ON storage.objects;
CREATE POLICY "Restaurant admins upload own assets"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
  );

DROP POLICY IF EXISTS "Restaurant admins update own assets" ON storage.objects;
CREATE POLICY "Restaurant admins update own assets"
  ON storage.objects
  FOR UPDATE
  TO authenticated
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
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'restaurant-assets'
    AND (storage.foldername(name))[1] = public.current_user_restaurant_id()::text
  );
