import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { QrCode } from "lucide-react";
import { getSupabasePublicConfig } from "@/lib/env";
import { getAuthenticatedAdminContext } from "@/lib/auth/restaurant-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { SignupForm } from "@/components/auth/SignupForm";
import { SupabaseSetupNotice } from "@/components/auth/SupabaseSetupNotice";

async function SignupContent() {
  const { configured } = getSupabasePublicConfig();
  if (!configured) {
    return <SupabaseSetupNotice />;
  }

  const context = await getAuthenticatedAdminContext();
  if (context.status === "ready" || context.status === "needs_restaurant") {
    redirect("/dashboard");
  }

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-white">
          <QrCode className="h-5 w-5" />
        </div>
        <CardTitle className="text-2xl">Register Your Restaurant</CardTitle>
        <CardDescription>
          Get your unique QR page (<code>/r/your-restaurant</code>) and start
          collecting dish-grounded Google reviews.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SignupForm />
      </CardContent>
    </Card>
  );
}

export default function SignupPage() {
  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <Link
          href="/"
          className="text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          ← Back to MenuReview QR
        </Link>
      </div>
      <Suspense
        fallback={
          <div className="mx-auto h-96 w-full max-w-xl animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <SignupContent />
      </Suspense>
    </div>
  );
}
