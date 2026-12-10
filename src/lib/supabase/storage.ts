import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export function buildRestaurantAssetPath(
  restaurantId: string,
  prefix: "logo" | "menu",
  extension: string,
): string {
  const safeExt = extension.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
  return `${restaurantId}/${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;
}

export function validateImageFile(file: {
  type: string;
  size: number;
}): { valid: true } | { valid: false; error: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return {
      valid: false,
      error: "Please upload a JPEG, PNG, WebP, or AVIF image.",
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: "Image must be 5 MB or smaller.",
    };
  }

  return { valid: true };
}

export async function uploadRestaurantAsset(
  restaurantId: string,
  prefix: "logo" | "menu",
  file: File,
): Promise<{ ok: true; publicUrl: string } | { ok: false; error: string }> {
  const check = validateImageFile(file);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const supabase = createBrowserSupabaseClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured in .env.local." };
  }

  const ext = file.name.split(".").pop() ?? "png";
  const filePath = buildRestaurantAssetPath(restaurantId, prefix, ext);

  const { error: uploadError } = await supabase.storage
    .from("restaurant-assets")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true,
    });

  if (uploadError) {
    return { ok: false, error: `Upload failed: ${uploadError.message}` };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("restaurant-assets").getPublicUrl(filePath);

  return { ok: true, publicUrl };
}
