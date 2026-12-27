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
    "How Motive Review QR handles restaurant admin data, minimal QR scan/click telemetry, local-only optional text formatting, and future Google Business Profile OAuth permissions.",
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
            Last updated: December 27, 2026
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-10 space-y-8 shadow-xs">
          <div className="space-y-2 border-b border-border-subtle pb-6">
            <div className="inline-flex items-center gap-2 text-emerald-700 text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="h-4 w-4" />
              Privacy &amp; Data Protection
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
              ). This policy explains honestly what data is processed during
              the pilot, how it is minimized, and how deletion or support
              requests work.
            </p>
          </div>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              1. Customer QR Flow &amp; Minimal Event Telemetry
            </h2>
            <p className="text-ink-muted">
              Diners scanning a restaurant QR code (<code>/r/[slug]</code>) do
              not register or provide a name, email address, or phone number. We
              log operational counts such as page opens, QR placement tags (
              <code>counter</code>, <code>table</code>, <code>receipt</code>, or{" "}
              <code>unknown</code>), selected menu item names, language choices,
              copy button taps, and outbound clicks to Google. When abuse
              protection is active, request IP addresses are processed only as a
              daily salted one-way cryptographic hash and never stored as raw
              IPs.
            </p>
            <p className="text-ink-muted">
              Any optional experience note typed by a diner is formatted{" "}
              <strong>locally in the browser</strong> for copy-and-paste to
              Google. Free-text guest drafts are <strong>not persisted</strong>{" "}
              into analytics event payloads; please avoid entering phone
              numbers, full names, or sensitive personal information.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              2. Business Owner Account Information
            </h2>
            <p className="text-ink-muted">
              When an authorized business owner creates an admin account, we
              store login credentials via Supabase Auth along with business name,
              slug, public logo/food photos, menu items, and official Google
              review URL. Row Level Security (RLS) restricts dashboard reads and
              updates to active, authorized members of that outlet.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              3. Google Business Profile Draft Tools &amp; Future OAuth Scope
            </h2>
            <p className="text-ink-muted">
              The current GBP Studio helps owners draft replies and schedule-ready
              post checklists for manual copy-and-paste. Direct OAuth automatic
              sync (scope <code>https://www.googleapis.com/auth/business.manage</code>
              ) is not yet active and remains subject to Google API approval and
              explicit owner authorization.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>
                We <strong>never sell, rent, or share</strong> restaurant
                records or future connected Google Business Profile data with
                data brokers or advertisers.
              </li>
              <li>
                Once OAuth integration is enabled for an approved account, owners
                may revoke access at any time to permanently remove stored OAuth
                tokens.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              4. Optional Third-Party AI Status &amp; Data Retention
            </h2>
            <p className="text-ink-muted">
              By default, optional third-party generative AI processing (Google
              Gemini) is <strong>disabled</strong> on both public QR diner flows
              and owner GBP draft routes, so customer notes and pasted reviews
              remain local to our server/browser templates. Should AI
              enhancement ever be enabled for eligible accounts under approved
              commercial terms, this policy will be updated accordingly.
            </p>
            <p className="text-ink-muted">
              Restaurant menu/analytics records are retained while the outlet
              subscription or pilot remains active, and are exported or
              permanently erased within 30 days of a verified owner deletion
              request.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              5. Contact, Data Export &amp; Deletion Requests
            </h2>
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
