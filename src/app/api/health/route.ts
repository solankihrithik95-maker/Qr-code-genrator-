import { connection, NextResponse } from "next/server";
import { getServerEnvStatus } from "@/lib/env";

export async function GET() {
  await connection();

  const env = getServerEnvStatus();

  return NextResponse.json({
    ok: true,
    service: "qr-review-assistant",
    status: "healthy",
    timestamp: new Date().toISOString(),
    configured:
      env.supabaseUrlConfigured &&
      env.supabaseAnonKeyConfigured &&
      env.supabaseServiceRoleConfigured,
  });
}
