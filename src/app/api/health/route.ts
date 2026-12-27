import { connection, NextResponse } from "next/server";
import { getServerEnvStatus } from "@/lib/env";

export async function GET() {
  await connection();

  const env = getServerEnvStatus();

  return NextResponse.json({
    ok: true,
    service: "qr-review-assistant",
    timestamp: new Date().toISOString(),
    readiness: {
      supabaseConfigured:
        env.supabaseUrlConfigured && env.supabaseAnonKeyConfigured,
      supabaseServiceRoleConfigured: env.supabaseServiceRoleConfigured,
      geminiConfigured: env.geminiConfigured,
      publicGeminiEnabled: env.publicGeminiEnabled,
      ownerGbpGeminiEnabled: env.ownerGbpGeminiEnabled,
      geminiModel: env.geminiModel,
      appUrl: env.appUrl,
    },
  });
}
