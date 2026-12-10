import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  AGENCY_NAME,
  AGENCY_TAGLINE,
  AGENCY_WEBSITE_URL,
  BRAND_LOGO_PATH,
  PRODUCT_NAME,
} from "@/lib/brand";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";

const CUSTOMER_STEPS = [
  {
    step: "01",
    title: "Scan Table QR",
    description:
      "Diner scans /r/[slug] right at their table and sees your branded digital menu with zero login.",
    icon: QrCode,
  },
  {
    step: "02",
    title: "Tap Dishes Ordered",
    description:
      "Multi-select favorite dishes from categories—or skip straight ahead in one tap.",
    icon: UtensilsCrossed,
  },
  {
    step: "03",
    title: "1-Tap Honest Draft",
    description:
      "Generates an authentic English, Hindi, or Hinglish review grounded strictly in chosen dishes.",
    icon: Sparkles,
  },
  {
    step: "04",
    title: "1-Tap Copy & Post",
    description:
      "One tap copies the review and opens Google Reviews directly—diners just paste and submit.",
    icon: CheckCircle2,
  },
];

const PACKAGES = [
  {
    name: "QR Review Setup + Standees",
    badge: "Starter SaaS",
    price: "₹1,999",
    priceNote: "one-time setup + ₹299/mo (or ₹2,499/yr)",
    description:
      "Ideal for cafes and restaurants ready to turn daily table footfall into genuine Google Maps reviews.",
    features: [
      "Custom branded page (/r/your-restaurant)",
      "Full menu categories & dish setup",
      "English, Hindi & Hinglish AI draft engine",
      "Verified direct Google Business Profile review link",
      "Print-ready QR standee assets & scan analytics",
    ],
    ctaLabel: "Book Setup with Motive Media",
    ctaHref: AGENCY_WEBSITE_URL,
    external: true,
    featured: false,
  },
  {
    name: "Motive Media Growth Bundle",
    badge: "Most Popular",
    price: "₹4,999 – ₹7,999",
    priceNote: "per month • full-service agency retainer",
    description:
      "Complete restaurant growth combining our QR Review system with Motive Media content shoots & branding.",
    features: [
      "Everything in QR Review Setup + priority support",
      "Monthly Instagram Reels & food shoot content",
      "Appetizing dish photography uploaded straight to your QR menu",
      "Google Business Profile optimization & local branding",
      "Monthly review scan & top-dish insights report",
    ],
    ctaLabel: "Partner with Motive Media",
    ctaHref: AGENCY_WEBSITE_URL,
    external: true,
    featured: true,
  },
];

const COMPLIANCE_POINTS = [
  "Equal access to Google Reviews for every diner—zero rating filters or review gating.",
  "Never invents food quality, ambience, star ratings, or staff names not chosen by the diner.",
  "No rewards, coupons, or pressure prompts attached to review submission.",
  "Strictly manual copy-and-paste by the customer inside Google's official review screen.",
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-border-subtle bg-surface/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-white p-0.5 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={BRAND_LOGO_PATH}
                alt={`${AGENCY_NAME} logo`}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-ink">
                {PRODUCT_NAME}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                by{" "}
                <a
                  href={AGENCY_WEBSITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand hover:underline"
                >
                  {AGENCY_NAME}
                </a>
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3 text-sm font-medium text-ink-muted">
            <a href="#workflow" className="hidden md:inline hover:text-ink transition-colors">
              15s Flow
            </a>
            <a href="#packages" className="hidden md:inline hover:text-ink transition-colors">
              Packages
            </a>
            <a href="#compliance" className="hidden lg:inline hover:text-ink transition-colors">
              Policy Safe
            </a>
            <Link
              href="/login"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
            >
              Admin Sign In
            </Link>
            <Link
              href="/r/apnaa-thhikaanaa"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Live Demo
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-6 lg:col-span-7">
              <Badge variant="brand">
                {AGENCY_NAME} • Hospitality Growth SaaS
              </Badge>
              <h1 className="text-4xl font-bold tracking-tight text-ink sm:text-5xl leading-[1.12]">
                Turn every table QR scan into an authentic Google review draft in{" "}
                <span className="text-brand">10–15 seconds</span>.
              </h1>
              <p className="text-base sm:text-lg text-ink-muted leading-relaxed">
                Diners skip leaving Google reviews because staring at a blank
                box feels like homework. With <strong>{PRODUCT_NAME}</strong>,
                guests tap the dishes they ordered, copy an instant English,
                Hindi, or Hinglish draft in 1 tap, and post straight to Google.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/r/apnaa-thhikaanaa"
                  className={buttonClasses({ variant: "primary", size: "lg" })}
                >
                  Try Live Demo: Apnaa Thhikaanaa
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={AGENCY_WEBSITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({ variant: "secondary", size: "lg" })}
                >
                  Book Setup with {AGENCY_NAME}
                  <ExternalLink className="h-4 w-4" />
                </a>
                <Link
                  href="/signup"
                  className={buttonClasses({ variant: "outline", size: "lg" })}
                >
                  Create Restaurant Account
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs sm:text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  100% Google Policy Safe
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                  <Sparkles className="h-4 w-4 text-brand" />
                  English • Hindi • Hinglish
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                  <QrCode className="h-4 w-4 text-ink" />
                  Print-Ready Table Standees
                </span>
              </div>
            </div>

            {/* Agency Showcase Card */}
            <div className="lg:col-span-5">
              <Card className="border-border-strong bg-surface shadow-sm overflow-hidden">
                <div className="h-2 bg-brand" />
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-white p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={BRAND_LOGO_PATH}
                        alt={`${AGENCY_NAME} logo`}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                        Live Client Showcase
                      </p>
                      <CardTitle className="text-lg">
                        Apnaa Thhikaanaa (Mumbai)
                      </CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <p className="text-ink-muted">
                    See how diners select Masala Dosa, Butter Pav Bhaji, or
                    Filter Coffee and copy an authentic Hinglish review in seconds.
                  </p>
                  <div className="rounded-xl bg-canvas p-3.5 space-y-2 border border-border-subtle">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-muted">QR Route</span>
                      <span className="font-mono font-semibold text-ink">
                        /r/apnaa-thhikaanaa
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-muted">Review Action</span>
                      <span className="font-semibold text-emerald-700">
                        1-Tap Copy + Direct Google Link
                      </span>
                    </div>
                  </div>
                  <Link
                    href="/r/apnaa-thhikaanaa"
                    className={buttonClasses({
                      variant: "primary",
                      size: "md",
                      fullWidth: true,
                    })}
                  >
                    Launch Live Table Flow
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* 15s Customer Flow */}
        <section
          id="workflow"
          className="border-y border-border-subtle bg-surface/60 py-14"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-ink">
                Designed for speed at the dining table
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-ink-muted">
                No customer registration, no phone number prompts, and no long
                surveys.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CUSTOMER_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.step} className="h-full">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-brand">
                          STEP {item.step}
                        </span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>
                      <CardTitle className="pt-2">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription>{item.description}</CardDescription>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Packages for Restaurants */}
        <section id="packages" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <Badge variant="neutral">Done-For-You Restaurant Plans</Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Launch in your restaurant with {AGENCY_NAME}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-ink-muted">
              Busy restaurant owners don&apos;t need another DIY tool to configure—we
              set up your menu, print standees, and pair it with social content.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {PACKAGES.map((pkg) => (
              <Card
                key={pkg.name}
                className={
                  pkg.featured
                    ? "border-brand/50 ring-2 ring-brand/15 bg-surface flex flex-col justify-between"
                    : "bg-surface flex flex-col justify-between"
                }
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-xl">{pkg.name}</CardTitle>
                    <Badge variant={pkg.featured ? "brand" : "neutral"}>
                      {pkg.badge}
                    </Badge>
                  </div>
                  <div className="pt-3">
                    <span className="text-3xl font-bold tracking-tight text-ink">
                      {pkg.price}
                    </span>
                    <p className="mt-0.5 text-xs font-medium text-ink-muted">
                      {pkg.priceNote}
                    </p>
                  </div>
                  <CardDescription className="pt-2">
                    {pkg.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <ul className="space-y-2.5 text-sm text-ink">
                    {pkg.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <a
                      href={pkg.ctaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClasses({
                        variant: pkg.featured ? "primary" : "secondary",
                        size: "lg",
                        fullWidth: true,
                      })}
                    >
                      {pkg.ctaLabel}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <Link
                      href="/signup"
                      className={buttonClasses({
                        variant: "outline",
                        size: "lg",
                      })}
                    >
                      Self-Serve
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Compliance */}
        <section id="compliance" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <Card className="border-emerald-200/80 bg-surface">
            <CardHeader>
              <div className="flex items-center gap-2 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Google Business Profile Safety
                </span>
              </div>
              <CardTitle className="pt-1 text-xl">
                Strict Anti-Gating & Anti-Fabrication Architecture
              </CardTitle>
              <CardDescription>
                Built to protect your restaurant&apos;s Google Maps listing from
                spam filters, review freezes, and policy penalties.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-3 sm:grid-cols-2">
                {COMPLIANCE_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 rounded-xl bg-canvas p-3.5 text-sm text-ink"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-surface py-7">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 overflow-hidden rounded-lg border border-border-subtle bg-white p-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={BRAND_LOGO_PATH}
                alt={`${AGENCY_NAME} logo`}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="font-semibold text-ink">
                {PRODUCT_NAME} by {AGENCY_NAME}
              </p>
              <p className="text-[11px] text-ink-subtle">{AGENCY_TAGLINE}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href={AGENCY_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand hover:underline inline-flex items-center gap-1"
            >
              Visit {AGENCY_WEBSITE_URL.replace("https://", "")}
              <ExternalLink className="h-3 w-3" />
            </a>
            <Link href="/dashboard" className="hover:text-ink">
              Admin Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
