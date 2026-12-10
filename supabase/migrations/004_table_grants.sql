-- ==============================================================================
-- Phase 2 Patch: Explicit Schema & Table Grants for Supabase Roles
-- Ensures anon, authenticated, and service_role have PostgreSQL table privileges
-- while Row Level Security (RLS) enforces strict multi-tenant access rules.
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- Public anonymous customer capabilities (enforced further by RLS policies)
GRANT SELECT ON public.restaurants, public.menu_categories, public.menu_items TO anon;
GRANT INSERT ON public.review_sessions, public.review_drafts, public.qr_events TO anon;

-- Authenticated restaurant admin capabilities (enforced strictly by RLS policies)
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.restaurants,
  public.profiles,
  public.menu_categories,
  public.menu_items,
  public.review_sessions,
  public.review_drafts,
  public.qr_events
TO authenticated;
