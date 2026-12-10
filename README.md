# QR-Based AI Google Review Assistant

A fast, mobile-first, multi-restaurant SaaS platform where diners scan a table QR code, tap the dishes they ordered, generate an authentic editable review draft (English, Hindi, or Hinglish) in seconds, and voluntarily post it on the restaurant's Google Business Profile.

## Key Features

- **10–15 Second Customer Flow (`/r/[slug]`)**: No sign-up, no personal data collection, category-grouped dish cards, and optional skip flow.
- **Dish-Grounded AI Drafts + Free Fallback**: Server-side Gemini integration (`@google/genai`, `gemini-2.5-flash`) with an automatic deterministic template fallback when `GEMINI_API_KEY` is omitted or unavailable.
- **Strict Google Policy Compliance**: Zero review gating, zero star filtering, zero rewards, and zero fabricated claims—every diner has equal access to the restaurant's configured Google Review link.
- **Multi-Tenant Admin Dashboard (`/dashboard`)**: Restaurant profile, logo/food image uploads, category & menu item management, dynamic PNG & print-ready QR code studio, and real analytics.

## Tech Stack

- **Framework**: Next.js (App Router), TypeScript, Tailwind CSS
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), Supabase Storage
- **AI (Optional)**: Google Gemini (`@google/genai`)
- **QR Codes**: `qrcode`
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
```

> **Security**: Never commit `.env.local` and never prefix `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` with `NEXT_PUBLIC_`.

## Local Development

```bash
npm install
npm run dev
```

Check `http://localhost:3000/api/health` to verify environment readiness.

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
- [ ] Phase 10: Testing, security checks & Vercel deployment
