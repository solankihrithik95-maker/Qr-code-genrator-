import { createHash } from "node:crypto";

export type BoundedJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; error: string };

/**
 * Enforces an explicit byte ceiling BEFORE full JSON parsing, rejecting both
 * declared Content-Length and chunked payloads that exceed `maxBytes`.
 */
export async function readBoundedJsonBody(
  request: Request,
  maxBytes = 16_384,
): Promise<BoundedJsonResult> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    const parsedLen = Number(declaredLength);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: "Request body exceeds size limit.",
      };
    }
  }

  let rawText = "";
  if (request.body) {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            await reader.cancel().catch(() => undefined);
            return {
              ok: false,
              status: 413,
              error: "Request body exceeds size limit.",
            };
          }
          rawText += decoder.decode(value, { stream: true });
        }
      }
      rawText += decoder.decode();
    } catch {
      return { ok: false, status: 400, error: "Invalid request stream." };
    }
  } else {
    rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: "Request body exceeds size limit.",
      };
    }
  }

  if (!rawText.trim()) {
    return { ok: false, status: 400, error: "Request body is empty." };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload." };
  }
}

/**
 * Returns a non-reversible daily-salted SHA-256 hash of the caller IP so rate
 * limiters work without storing raw IP addresses.
 */
export function getClientIpHash(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const rawIp =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";

  const dayKey = new Date().toISOString().slice(0, 10);
  const salt =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 16) ||
    "motive-rate-salt";

  return createHash("sha256")
    .update(`${dayKey}:${salt}:${rawIp}`)
    .digest("hex")
    .slice(0, 24);
}
