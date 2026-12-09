import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, StatusBanner } from "@/components/ui";

export function SupabaseSetupNotice() {
  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle>Connect Supabase to Enable Auth & Database</CardTitle>
        <CardDescription>
          Environment variables are not configured yet. Follow these steps to
          activate authentication and multi-restaurant storage:
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <StatusBanner tone="warning" title="Missing Supabase Configuration">
          Copy <code>.env.example</code> to <code>.env.local</code> and add{" "}
          <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
        </StatusBanner>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-ink-muted">
          <li>
            Create a free Supabase project and copy your Project URL and Anon
            Key from <strong>Settings → API</strong> into <code>.env.local</code>.
          </li>
          <li>
            Run the SQL files in <code>supabase/migrations/</code> (
            <code>001_initial_schema.sql</code>,{" "}
            <code>002_rls_policies.sql</code>,{" "}
            <code>003_storage_bucket.sql</code>) inside the Supabase SQL Editor.
          </li>
          <li>
            Optionally run <code>supabase/seed_apnaa_thhikaanaa.sql</code> to
            seed <strong>Apnaa Thhikaanaa</strong>&apos;s starter menu.
          </li>
          <li>Restart the Next.js dev server and reload this page.</li>
        </ol>
        <div className="pt-2">
          <Link
            href="/"
            className="text-sm font-medium text-brand hover:underline"
          >
            ← Back to home
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
