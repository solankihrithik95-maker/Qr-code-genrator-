import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  MessageSquareText,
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
  WHATSAPP_NUMBER_DISPLAY,
  buildWhatsAppUrl,
} from "@/lib/brand";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";

const WHATSAPP_BOOKING_URL = buildWhatsAppUrl();
const WHATSAPP_GROWTH_URL = buildWhatsAppUrl(
  "Hi, I’m interested in the Motive Media Growth Bundle for my restaurant. Restaurant name: __. Area: __.",
);

const CUSTOMER_STEPS = [
  {
    step: "01",
    title: "Scan Table or Counter QR",
    description:
      "Diners see your digital menu immediately—with a 1-tap Write on Google shortcut at the top.",
    icon: QrCode,
  },
  {
    step: "02",
    title: "Tap Dishes Ordered",
    description:
      "Pick dishes right off the menu in one tap—or skip straight ahead with zero login.",
    icon: UtensilsCrossed,
  },
  {
    step: "03",
    title: "1-Tap Highlights = Instant Draft",
    description:
      "Tap quick experience chips in English, Hindi, or Hinglish—the draft generates in 0 seconds, with optional AI polish.",
    icon: MessageSquareText,
  },
  {
    step: "04",
    title: "1-Tap Copy & Open Google",
    description:
      "Copies the edited text and opens your Google review page so guests simply paste and post if they choose.",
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
      "Ideal for cafes and restaurants turning daily table and counter visits into authentic, guest-written Google reviews.",
    features: [
      "Custom branded page (/r/your-restaurant)",
      "Full menu categories & dish setup",
      "English, Hindi & Hinglish honest draft assistant",
      "Verified direct Google Business Profile review link",
      "Print-ready QR assets & scan/click analytics",
    ],
    ctaLabel: "Book Setup on WhatsApp",
    ctaHref: WHATSAPP_BOOKING_URL,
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
      "Everything in QR Review Setup + priority WhatsApp support",
      "Monthly Instagram Reels & food shoot content",
      "Appetizing dish photography uploaded straight to your QR menu",
      "Google Business Profile optimization & local branding",
      "Monthly QR scan & Google handoff insights report",
    ],
    ctaLabel: "Message on WhatsApp",
    ctaHref: WHATSAPP_GROWTH_URL,
    featured: true,
  },
];

const COMPLIANCE_POINTS = [
  "Guests choose what to write and whether to post—zero review gating or rating filters.",
  "Requires the diner's own input before generating text; preserves both praise and criticism faithfully.",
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
            <a
              href="#workflow"
              className="hidden md:inline hover:text-ink transition-colors"
            >
              15s Flow
            </a>
            <a
              href="#packages"
              className="hidden md:inline hover:text-ink transition-colors"
            >
              Packages
            </a>
            <a
              href="#compliance"
              className="hidden lg:inline hover:text-ink transition-colors"
            >
              How It Works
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
                Help guests turn a quick visit note into an honest Google review
                in <span className="text-brand">10–15 seconds</span>.
              </h1>
              <p className="text-base sm:text-lg text-ink-muted leading-relaxed">
                Many diners skip reviewing simply because starting from a blank
                box takes effort. With <strong>{PRODUCT_NAME}</strong>, guests
                can write directly on Google in 1 tap—or format their own quick
                English, Hindi, or Hinglish note without losing their meaning.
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
                  href={WHATSAPP_BOOKING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({
                    variant: "secondary",
                    size: "lg",
                  })}
                >
                  <MessageCircle className="h-4 w-4" />
                  Book Setup on WhatsApp
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs sm:text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  Guests choose what to write and whether to post.
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                  <Sparkles className="h-4 w-4 text-brand" />
                  English • Hindi • Hinglish
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                  <QrCode className="h-4 w-4 text-ink" />
                  Print-Ready QR Assets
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
                    Test the live guest flow: tap Write on Google immediately, or
                    turn a brief note into an editable English, Hindi, or
                    Hinglish draft.
                  </p>
                  <div className="rounded-xl bg-canvas p-3.5 space-y-2 border border-border-subtle">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-muted">
                        QR Route
                      </span>
                      <span className="font-mono font-semibold text-ink">
                        /r/apnaa-thhikaanaa
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-muted">
                        Review Action
                      </span>
                      <span className="font-semibold text-emerald-700">
                        Direct Google Link or Guided Draft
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
                Designed for speed at the table or billing counter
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
              We configure your menu, verify your Google review link, and
              deliver print-ready QR assets for your tables—or pair it with
              monthly social content.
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
                    <MessageCircle className="h-4 w-4" />
                    {pkg.ctaLabel}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Self-Serve Account Bar (intentionally placed below WhatsApp booking) */}
          <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-ink">
                Want to explore or configure your menu yourself?
              </p>
              <p className="text-xs text-ink-muted">
                Restaurant owners can set up their profile and download QR codes
                in minutes.
              </p>
            </div>
            <Link
              href="/signup"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              Create Restaurant Account
            </Link>
          </div>
        </section>

        {/* Compliance */}
        <section id="compliance" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <Card className="border-emerald-200/80 bg-surface">
            <CardHeader>
              <div className="flex items-center gap-2 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Honest & Unbiased Review Flow
                </span>
              </div>
              <CardTitle className="pt-1 text-xl">
                Strict Anti-Gating & Anti-Fabrication Architecture
              </CardTitle>
              <CardDescription>
                Every diner gets equal access to Google Reviews—guests choose
                what to write and whether to post.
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
              href={WHATSAPP_BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              WhatsApp {WHATSAPP_NUMBER_DISPLAY}
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={AGENCY_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand hover:underline inline-flex items-center gap-1"
            >
              Visit {AGENCY_WEBSITE_URL.replace("https://", "")}
              <ExternalLink className="h-3 w-3" />
            </a>
            <Link href="/privacy" className="hover:text-ink">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-ink">
              Terms
            </Link>
            <Link href="/dashboard" className="hover:text-ink">
              Admin Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
