# QR-Based AI Google Review Assistant

A fast, mobile-first, multi-restaurant SaaS platform where diners scan a table QR code, tap the dishes they ordered, generate an authentic editable review draft (English, Hindi, or Hinglish) in seconds, and voluntarily post it on the restaurant's Google Business Profile.

## Key Features

- **10–15 Second Customer Flow (`/r/[slug]`)**: Zero login or personal data prompts, category-grouped dish cards, optional skip flow, and 1-tap draft generation.
- **Dish-Grounded AI Drafts + Free Fallback**: Server-side Google Gemini (`@google/genai`, `gemini-3.5-flash-lite`) with an automatic deterministic template fallback when `GEMINI_API_KEY` is omitted or unavailable.
- **Strict Google Policy Compliance**: Zero review gating, zero star filtering, zero incentives, and zero fabricated quality claims—every diner has equal access to the restaurant's configured Google Review link.
- **Multi-Tenant Admin Dashboard (`/dashboard`)**: Restaurant profile & logo upload, category & menu item CRUD with food photos and active toggles, dynamic PNG & printable standee QR code studio, and real analytics.

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Database, Auth & Storage**: Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), Supabase Storage (`restaurant-assets`)
- **AI (Optional)**: Google Gemini (`@google/genai`)
- **QR Codes**: `qrcode`
- **Testing**: Vitest
- **Deployment**: Vercel

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
ENABLE_PUBLIC_GEMINI_AI=false
ENABLE_OWNER_GBP_GEMINI_AI=false
```

> **Security Rules**: Never commit `.env.local` and never prefix `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` with `NEXT_PUBLIC_`. Keep `ENABLE_PUBLIC_GEMINI_AI=false` and `ENABLE_OWNER_GBP_GEMINI_AI=false` unless Google API under-18 / data-processing terms are explicitly resolved.

## Supabase Setup

1. Run the SQL migrations in your Supabase **SQL Editor** in order (or run [supabase/setup_all.sql](supabase/setup_all.sql) once):
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_storage_bucket.sql`
   - `supabase/migrations/004_table_grants.sql`
   - `supabase/migrations/006_p0_security_hardening.sql` *(P0 tenant lock, role enforcement, no anon writes, server rate limit RPC)*
   - `supabase/migrations/007_p1_placement_and_pause.sql` *(P1 `?src=` attribution, outlet pause/resume, bounded monthly SQL summary)*
   - `supabase/migrations/008_custom_themes_and_menu_pricing.sql` *(P2 custom per-outlet menu themes, dish prices, dietary tags & contact card)*
   - *(Optional seed)* `supabase/seed_apnaa_thhikaanaa_full_menu.sql` for Apnaa Thhikaanaa's full PDF menu & custom mustard-green theme
   - *(Optional later)* `supabase/migrations/005_gbp_studio.sql` only when enabling persisted GBP reply/post history
2. In Supabase **Authentication → URL Configuration**, add your local and production callback URLs to **Redirect URLs**:
   - `http://localhost:3000/auth/callback`
   - `https://your-vercel-domain.vercel.app/auth/callback`
3. *(Optional)* If you seeded **Apnaa Thhikaanaa** via SQL and want to manage it from an existing Supabase Auth user, create a user in Supabase Auth and link it via SQL Editor:
   ```sql
   INSERT INTO public.profiles (user_id, restaurant_id, role)
   SELECT '<AUTH_USER_UUID>', id, 'owner'
   FROM public.restaurants
   WHERE slug = 'apnaa-thhikaanaa'
   ON CONFLICT (user_id) DO NOTHING;
   ```
   Then replace its `google_review_url` in `/dashboard/settings` with your direct `https://g.page/r/.../review` link.

## Local Development & Verification

```bash
npm install
npm run dev
```

Verify health & tests:

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

Check `http://localhost:3000/api/health` to confirm Supabase and Gemini readiness.

## Vercel Deployment

1. Push your code to GitHub (`main` branch).
2. Import the repository in **Vercel → Add New Project**.
3. Add the environment variables from `.env.example` under **Project Settings → Environment Variables**, setting `NEXT_PUBLIC_APP_URL` to your deployed `https://your-project.vercel.app` URL.
4. Deploy! Then add `https://your-project.vercel.app/auth/callback` to Supabase **Authentication → URL Configuration → Redirect URLs**.
5. Open `/dashboard/qr` on your live domain to download and print table QR standees pointing to your production `/r/[slug]` URL.

## Build Roadmap Status

- [x] Phase 1: Project setup, TypeScript domain types, validators, UI primitives, health API
- [x] Phase 2: Supabase schema, authentication, RLS policies, storage bucket & Apnaa Thhikaanaa seed
- [x] Phase 3: Restaurant admin dashboard, sidebar shell, logo upload & settings
- [x] Phase 4: Menu management (categories, dishes, food photos, active toggles)
- [x] Phase 5: Public customer QR landing page (`/r/[slug]`)
- [x] Phase 6: Fast review draft generation (Gemini `gemini-3.5-flash-lite` + grounded fallback)
- [x] Phase 7: Copy & Google review link integration (`ReviewDraftCard`, clipboard fallback, policy guidance)
- [x] Phase 8: Dynamic QR generation (`/dashboard/qr`, PNG & printable standee card)
- [x] Phase 9: Analytics (`/api/analytics/event` & `/dashboard/analytics`)
- [x] Phase 10: Security audit tests, live E2E verification & Vercel deployment documentation
