import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import {
  AGENCY_NAME,
  AGENCY_WEBSITE_URL,
  PRODUCT_NAME,
  WHATSAPP_NUMBER_DISPLAY,
  buildWhatsAppUrl,
} from "@/lib/brand";

export const metadata: Metadata = {
  title: `Terms of Service — ${PRODUCT_NAME} by ${AGENCY_NAME}`,
  description:
    "Terms of Service for businesses and diners using Motive Review QR.",
};

export default function TermsOfServicePage() {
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
            <div className="inline-flex items-center gap-2 text-brand text-xs font-semibold uppercase tracking-wider">
              <FileText className="h-4 w-4" />
              Service Agreement
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-ink">
              Terms of Service
            </h1>
            <p className="text-sm text-ink-muted">
              By accessing or configuring {PRODUCT_NAME} by {AGENCY_NAME}, you
              agree to the terms below.
            </p>
          </div>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              1. Honest & Policy-Compliant Review Usage
            </h2>
            <p className="text-ink-muted">
              Businesses using {PRODUCT_NAME} agree to provide equal access to
              Google Reviews for all customers. Businesses must never use the
              platform to offer incentives/rewards for positive reviews, block or
              filter negative feedback from reaching Google, or fabricate
              dish/visit claims.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              2. Business Content & Google Business Profile Replies
            </h2>
            <p className="text-ink-muted">
              Menu descriptions, photos, scheduled Google posts, and review
              replies created or published through the admin dashboard remain the
              responsibility of the authorized business owner or manager.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              3. Metrics Disclaimer
            </h2>
            <p className="text-ink-muted">
              QR dashboard metrics measure QR opens, draft interactions, copy
              taps, and outbound Google link clicks unless connected directly to
              an authorized Google Business Profile Performance integration.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-ink">
            <h2 className="text-lg font-bold text-ink">
              4. Billing, Support & Cancellation
            </h2>
            <p className="text-ink-muted">
              Monthly software plans may be cancelled before the next billing
              cycle. One-time physical setup/standee fees cover completed
              configuration and deliverables. Support is available via WhatsApp
              at{" "}
              <a
                href={buildWhatsAppUrl("Hi Motive Media, I need support for Motive Review QR.")}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand underline"
              >
                {WHATSAPP_NUMBER_DISPLAY}
              </a>{" "}
              or{" "}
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
