import { describe, expect, it } from "vitest";
import {
  buildRestaurantAssetPath,
  validateImageFile,
} from "@/lib/supabase/storage";
import { menuCategorySchema, menuItemSchema } from "@/lib/validators/restaurant";

describe("Phase 4: Menu Management Validation & Storage Helpers", () => {
  it("scopes menu item uploads under <restaurantId>/menu-...", () => {
    const restaurantId = "123e4567-e89b-12d3-a456-426614174000";
    const path = buildRestaurantAssetPath(restaurantId, "menu", "WebP");

    expect(path.startsWith(`${restaurantId}/menu-`)).toBe(true);
    expect(path.endsWith(".webp")).toBe(true);
  });

  it("rejects oversized or unsupported image files", () => {
    expect(
      validateImageFile({ type: "image/svg+xml", size: 1024 }).valid,
    ).toBe(false);
    expect(
      validateImageFile({ type: "image/jpeg", size: 6 * 1024 * 1024 }).valid,
    ).toBe(false);
    expect(validateImageFile({ type: "image/png", size: 512_000 }).valid).toBe(
      true,
    );
  });

  it("validates category & dish creation schemas", () => {
    expect(menuCategorySchema.safeParse({ name: "X" }).success).toBe(false);
    expect(
      menuCategorySchema.parse({ name: "Pav Bhaji & Fast Food", display_order: 2 })
        .display_order,
    ).toBe(2);

    const dish = menuItemSchema.parse({
      name: "Butter Pav Bhaji",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      description: "Mumbai-style spiced bhaji with buttered pav",
      is_active: false,
      display_order: 1,
    });
    expect(dish.is_active).toBe(false);
    expect(dish.name).toBe("Butter Pav Bhaji");
  });
});
