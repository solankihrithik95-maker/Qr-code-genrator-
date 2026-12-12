import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_RAW_UPLOAD_BYTES = 20 * 1024 * 1024;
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

  if (file.size > MAX_RAW_UPLOAD_BYTES) {
    return {
      valid: false,
      error: "Image must be 20 MB or smaller.",
    };
  }

  return { valid: true };
}

async function compressImageIfNeeded(
  file: File,
): Promise<{ blob: Blob; ext: string; contentType: string }> {
  // Keep small images untouched; compress/resize larger phone camera photos
  if (
    file.size <= 800 * 1024 ||
    typeof document === "undefined" ||
    typeof createImageBitmap !== "function"
  ) {
    const ext = file.name.split(".").pop() ?? "jpg";
    return { blob: file, ext, contentType: file.type };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      const ext = file.name.split(".").pop() ?? "jpg";
      return { blob: file, ext, contentType: file.type };
    }

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    bitmap.close();

    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), "image/webp", 0.85),
    );

    if (compressed && compressed.size > 0 && compressed.size < file.size) {
      return { blob: compressed, ext: "webp", contentType: "image/webp" };
    }
  } catch {
    // Fall back to original file if browser canvas compression fails
  }

  const ext = file.name.split(".").pop() ?? "jpg";
  return { blob: file, ext, contentType: file.type };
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

  const prepared = await compressImageIfNeeded(file);
  if (prepared.blob.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      ok: false,
      error: "Image could not be compressed under 5 MB. Try a smaller photo.",
    };
  }

  const filePath = buildRestaurantAssetPath(restaurantId, prefix, prepared.ext);

  const { error: uploadError } = await supabase.storage
    .from("restaurant-assets")
    .upload(filePath, prepared.blob, {
      cacheControl: "3600",
      contentType: prepared.contentType,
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
