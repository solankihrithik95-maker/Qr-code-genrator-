import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const MAX_MEMORY_BUCKETS = 5_000;
const memoryStore = new Map<string, MemoryBucket>();

export interface RateLimitCheck {
  bucketKey: string;
  windowSeconds: number;
  maxHits: number;
  adminSupabase?: SupabaseClient<Database> | null;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  source: "shared_rpc" | "memory_fallback";
}

function consumeMemoryRateLimit(
  bucketKey: string,
  windowSeconds: number,
  maxHits: number,
): boolean {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  if (memoryStore.size >= MAX_MEMORY_BUCKETS) {
    for (const [key, bucket] of memoryStore.entries()) {
      if (bucket.resetAt <= now) {
        memoryStore.delete(key);
      }
    }
    if (memoryStore.size >= MAX_MEMORY_BUCKETS) {
      const oldestKey = memoryStore.keys().next().value;
      if (oldestKey) memoryStore.delete(oldestKey);
    }
  }

  const current = memoryStore.get(bucketKey);
  if (!current || current.resetAt <= now) {
    memoryStore.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return true;
  }

  current.count += 1;
  return current.count <= maxHits;
}

/**
 * Two-tier rate limiter:
 *  1) Fast local burst guard inside the Node process
 *  2) Atomic Postgres RPC (`consume_rate_limit`) shared across serverless
 *     instances when migration 006 is applied (falls back cleanly pre-006).
 */
export async function checkRateLimit(
  check: RateLimitCheck,
): Promise<RateLimitResult> {
  const memoryAllowed = consumeMemoryRateLimit(
    check.bucketKey,
    check.windowSeconds,
    check.maxHits,
  );

  if (!memoryAllowed) {
    return { allowed: false, remaining: 0, source: "memory_fallback" };
  }

  if (check.adminSupabase) {
    try {
      const { data, error } = await (check.adminSupabase.rpc as unknown as (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{
        data: Array<{ allowed: boolean; current_count: number }> | null;
        error: { code?: string; message?: string } | null;
      }>)("consume_rate_limit", {
        p_bucket_key: check.bucketKey,
        p_window_seconds: check.windowSeconds,
        p_max_hits: check.maxHits,
      });

      if (!error && Array.isArray(data) && data.length > 0) {
        const row = data[0]!;
        return {
          allowed: Boolean(row.allowed),
          remaining: Math.max(0, check.maxHits - (row.current_count ?? 1)),
          source: "shared_rpc",
        };
      }
    } catch {
      // Pre-006 or transient DB issue: keep Layer 1 guard without taking down app
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, check.maxHits - (memoryStore.get(check.bucketKey)?.count ?? 1)),
    source: "memory_fallback",
  };
}

export function resetMemoryRateLimitsForTest() {
  memoryStore.clear();
}
