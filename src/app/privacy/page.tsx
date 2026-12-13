import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import {
  AGENCY_NAME,
  AGENCY_WEBSITE_URL,
  PRODUCT_NAME,
  WHATSAPP_NUMBER_DISPLAY,
  buildWhatsAppUrl,
} from "@/lib/brand";

export const metadata: Metadata = {
  title: `Privacy Policy — ${PRODUCT_NAME} by ${AGENCY_NAME}`,
  description:
    "How Motive Review QR handles restaurant admin data, anonymous customer QR interactions, and Google Business Profile API permissions.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {PRODUCT_NAME}
          </Link>
          <span className="text-xs font-medium text-ink-muted">
            Last updated: December 2026
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-10 space-y-8 shadow-xs">
          <div className="space-y-2 border-b border-border-subtle pb-6">
            <div className="inline-flex items-center gap-2 text-emerald-700 text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="h-4 w-4" />
              Privacy & Data Protection
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-ink">
              Privacy Policy
            </h1>
            <p className="text-sm text-ink-muted">
              {PRODUCT_NAME} is operated by {AGENCY_NAME} (
              <a
                href={AGENCY_WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand underline"
              >
                {AGENCY_WEBSITE_URL}
              </a>
              ). This policy explains what data we collect, how it is used, and
              how Google Business Profile API permissions are handled.
            </p>
          </div>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              1. Customer QR Experience (Zero Personal Data)
            </h2>
            <p className="text-ink-muted">
              Diners scanning a restaurant QR code (<code>/r/[slug]</code>) do
              not register or provide a name, email address, or phone number.
              We log only anonymous operational events (QR opens, selected dish
              names, chosen language, copy button taps, and outbound Google
              link taps) for restaurant owner analytics.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              2. Business Owner Account Information
            </h2>
            <p className="text-ink-muted">
              When a restaurant or local business creates an admin account, we
              store authentication details (email via Supabase Auth), business
              name, slug, logo, description, menu/service items, and the
              business&apos;s official Google review link. Row Level Security
              (RLS) isolates each business account so owners only access their
              own outlet&apos;s data.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              3. Google Business Profile API Data & Limited Use
            </h2>
            <p className="text-ink-muted">
              When an authorized business owner connects their Google Business
              Profile using OAuth scope{" "}
              <code>https://www.googleapis.com/auth/business.manage</code>,{" "}
              {PRODUCT_NAME} accesses location details, incoming Google reviews,
              owner replies, scheduled Google Business posts, business photos,
              and Search/Maps performance metrics strictly to display and manage
              those features inside the business owner&apos;s dashboard.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>
                We <strong>never sell, rent, or share</strong> Google Business
                Profile data with third-party data brokers or advertisers.
              </li>
              <li>
                We <strong>do not use</strong> connected Google Business Profile
                data to train generalized AI models.
              </li>
              <li>
                Business owners can revoke access or disconnect their profile at
                any time, upon which stored OAuth tokens are permanently deleted.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              4. AI Draft & Reply Generation
            </h2>
            <p className="text-ink-muted">
              When drafting review assistance text, AI replies, or Google post
              suggestions, only the business name, selected items/dishes, and
              explicit user-entered text are sent to our server-side Gemini API
              integration.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">5. Contact & Deletion Requests</h2>
            <p className="text-ink-muted">
              To request account deletion, data export, or support regarding
              this Privacy Policy, contact {AGENCY_NAME} via WhatsApp at{" "}
              <a
                href={buildWhatsAppUrl("Hi Motive Media, I have a privacy or data request for Motive Review QR.")}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand underline"
              >
                {WHATSAPP_NUMBER_DISPLAY}
              </a>{" "}
              or visit{" "}
              <a
                href={AGENCY_WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand underline"
              >
                {AGENCY_WEBSITE_URL}
              </a>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
