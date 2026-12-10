import Link from "next/link";
import { CheckCircle2, QrCode, ShieldCheck, Sparkles, UtensilsCrossed } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";

const CUSTOMER_STEPS = [
  {
    step: "01",
    title: "Scan Table QR",
    description:
      "Diner scans /r/[slug] and lands straight on your branded menu with zero login or forms.",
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
    title: "Generate Honest Draft",
    description:
      "Gemini (or offline fallback) drafts a natural English, Hindi, or Hinglish review grounded only in chosen dishes.",
    icon: Sparkles,
  },
  {
    step: "04",
    title: "Copy & Post to Google",
    description:
      "Customer edits freely, taps Copy, and opens your verified Google Business Profile link to paste and submit.",
    icon: CheckCircle2,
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
      <header className="border-b border-border-subtle bg-surface/85 backdrop-blur-sm sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-xs">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-ink">
                MenuReview QR
              </p>
              <p className="text-[11px] text-ink-muted">
                Multi-Restaurant Google Review Assistant
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-3 text-sm font-medium text-ink-muted">
            <a href="#workflow" className="hidden sm:inline hover:text-ink transition-colors">
              15s Flow
            </a>
            <a href="#compliance" className="hidden sm:inline hover:text-ink transition-colors">
              Policy Compliance
            </a>
            <Link
              href="/login"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl space-y-6">
            <Badge variant="brand">Live QR Menu Ready • Apnaa Thhikaanaa & Multi-Restaurant SaaS</Badge>
            <h1 className="text-4xl font-bold tracking-tight text-ink sm:text-5xl leading-[1.12]">
              Turn every table QR scan into an authentic Google review draft in{" "}
              <span className="text-brand">10–15 seconds</span>.
            </h1>
            <p className="text-base sm:text-lg text-ink-muted leading-relaxed">
              Customers hate staring at a blank Google review box. Let diners
              tap the dishes they actually ate, get a natural draft in English,
              Hindi, or Hinglish, and post directly on Google—without violating
              Google review policies.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/r/apnaa-thhikaanaa"
                className={buttonClasses({ variant: "primary", size: "lg" })}
              >
                Try Apnaa Thhikaanaa QR Flow
              </Link>
              <Link
                href="/signup"
                className={buttonClasses({ variant: "secondary", size: "lg" })}
              >
                Register Your Restaurant
              </Link>
              <Link
                href="/dashboard"
                className={buttonClasses({ variant: "outline", size: "lg" })}
              >
                Open Admin Dashboard
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-ink-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Zero Review Gating
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                <Sparkles className="h-4 w-4 text-brand" />
                Gemini AI + Deterministic Fallback
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 border border-border-subtle">
                <QrCode className="h-4 w-4 text-ink" />
                Multi-Tenant SaaS (/r/apnaa-thhikaanaa)
              </span>
            </div>
          </div>
        </section>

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

        <section id="compliance" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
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

      <footer className="border-t border-border-subtle bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>MenuReview QR — Multi-Restaurant QR Google Review SaaS</p>
          <p>Next.js App Router • TypeScript • Tailwind CSS • Supabase • Gemini</p>
        </div>
      </footer>
    </div>
  );
}
