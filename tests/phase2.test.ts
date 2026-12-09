import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getSupabasePublicConfig, getServerEnvStatus } from "@/lib/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("Phase 2: Supabase Migrations & Seed Verification", () => {
  it("defines all required multi-tenant tables and indexes in 001_initial_schema.sql", () => {
    const sql = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/001_initial_schema.sql"),
      "utf8",
    );

    const requiredTables = [
      "public.restaurants",
      "public.profiles",
      "public.menu_categories",
      "public.menu_items",
      "public.review_sessions",
      "public.review_drafts",
      "public.qr_events",
    ];

    for (const table of requiredTables) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }

    expect(sql).toContain("idx_restaurants_slug");
    expect(sql).toContain("idx_menu_items_restaurant_active_order");
  });

  it("enables RLS on every table and scopes tenant isolation via profiles", () => {
    const rls = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/002_rls_policies.sql"),
      "utf8",
    );

    const rlsTables = [
      "public.restaurants",
      "public.profiles",
      "public.menu_categories",
      "public.menu_items",
      "public.review_sessions",
      "public.review_drafts",
      "public.qr_events",
    ];

    for (const table of rlsTables) {
      expect(rls).toContain(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`);
    }

    expect(rls).toContain("current_user_restaurant_id()");
    expect(rls).toContain("create_restaurant_for_current_user");
    expect(rls).toContain("is_active = true");
  });

  it("configures tenant-isolated restaurant-assets storage bucket", () => {
    const storageSql = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/003_storage_bucket.sql"),
      "utf8",
    );

    expect(storageSql).toContain("'restaurant-assets'");
    expect(storageSql).toContain("current_user_restaurant_id()::text");
  });

  it("includes idempotent seed data for Apnaa Thhikaanaa", () => {
    const seedSql = fs.readFileSync(
      path.join(ROOT, "supabase/seed_apnaa_thhikaanaa.sql"),
      "utf8",
    );

    expect(seedSql).toContain("'apnaa-thhikaanaa'");
    expect(seedSql).toContain("'Masala Dosa'");
    expect(seedSql).toContain("ON CONFLICT (slug) DO NOTHING");
  });

  it("treats unset or placeholder Supabase env vars as unconfigured safely", () => {
    const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const originalAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const originalService = process.env.SUPABASE_SERVICE_ROLE_KEY;

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-supabase-anon-key";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "your-supabase-service-role-key";

    const pub = getSupabasePublicConfig();
    const status = getServerEnvStatus();
    const admin = createAdminSupabaseClient();

    expect(pub.configured).toBe(false);
    expect(status.supabaseUrlConfigured).toBe(false);
    expect(status.supabaseServiceRoleConfigured).toBe(false);
    expect(admin).toBeNull();

    if (originalUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (originalAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnon;
    else delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (originalService !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = originalService;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });
});
