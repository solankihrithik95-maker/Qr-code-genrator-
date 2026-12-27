"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  canManageMenu,
  getAuthenticatedAdminContext,
} from "@/lib/auth/restaurant-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  menuCategorySchema,
  menuItemSchema,
} from "@/lib/validators/restaurant";
import type { DietaryTag, MenuCategory, MenuItem } from "@/types/domain";

const uuidSchema = z.string().uuid("Invalid identifier.");

const optionalImageUrlSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null))
  .superRefine((val, ctx) => {
    if (!val) return;
    try {
      const parsed = new URL(val);
      if (parsed.protocol !== "https:") {
        ctx.addIssue({
          code: "custom",
          message: "Image URL must use HTTPS.",
        });
      }
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Invalid image URL.",
      });
    }
  });

export type MenuActionResult<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; message: string };

function revalidateMenuRoutes(slug: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/menu");
  revalidatePath(`/r/${slug}`);
}

export async function createCategoryAction(payload: {
  name: string;
  display_order?: number;
}): Promise<MenuActionResult<MenuCategory>> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message:
        context.status === "suspended"
          ? "Your restaurant membership has been paused."
          : "Authentication required.",
    };
  }
  if (!canManageMenu(context.profile.role)) {
    return {
      ok: false,
      message: "Only owners or managers can update the menu.",
    };
  }

  const parsed = menuCategorySchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid category data.",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client unavailable." };
  }

  const { data, error } = await supabase
    .from("menu_categories")
    .insert({
      restaurant_id: context.restaurant.id,
      name: parsed.data.name,
      display_order: parsed.data.display_order,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Failed to add category." };
  }

  revalidateMenuRoutes(context.restaurant.slug);
  return {
    ok: true,
    message: `Category "${data.name}" added.`,
    data: data as MenuCategory,
  };
}

export async function updateCategoryAction(payload: {
  id: string;
  name: string;
  display_order: number;
}): Promise<MenuActionResult<MenuCategory>> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message:
        context.status === "suspended"
          ? "Your restaurant membership has been paused."
          : "Authentication required.",
    };
  }
  if (!canManageMenu(context.profile.role)) {
    return {
      ok: false,
      message: "Only owners or managers can update the menu.",
    };
  }

  const idCheck = uuidSchema.safeParse(payload.id);
  const parsed = menuCategorySchema.safeParse(payload);
  if (!idCheck.success || !parsed.success) {
    return {
      ok: false,
      message:
        (!idCheck.success && idCheck.error.issues[0]?.message) ||
        parsed.error?.issues[0]?.message ||
        "Invalid category details.",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client unavailable." };
  }

  const { data, error } = await supabase
    .from("menu_categories")
    .update({
      name: parsed.data.name,
      display_order: parsed.data.display_order,
    })
    .eq("id", idCheck.data)
    .eq("restaurant_id", context.restaurant.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: error?.message ?? "Failed to update category.",
    };
  }

  revalidateMenuRoutes(context.restaurant.slug);
  return {
    ok: true,
    message: `Category "${data.name}" updated.`,
    data: data as MenuCategory,
  };
}

export async function deleteCategoryAction(
  categoryId: string,
): Promise<MenuActionResult> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message:
        context.status === "suspended"
          ? "Your restaurant membership has been paused."
          : "Authentication required.",
    };
  }
  if (!canManageMenu(context.profile.role)) {
    return {
      ok: false,
      message: "Only owners or managers can update the menu.",
    };
  }

  const idCheck = uuidSchema.safeParse(categoryId);
  if (!idCheck.success) {
    return { ok: false, message: "Invalid category ID." };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client unavailable." };
  }

  const { error } = await supabase
    .from("menu_categories")
    .delete()
    .eq("id", idCheck.data)
    .eq("restaurant_id", context.restaurant.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateMenuRoutes(context.restaurant.slug);
  return {
    ok: true,
    message: "Category deleted. Dishes remain available under Uncategorized.",
  };
}

export async function createMenuItemAction(payload: {
  name: string;
  category_id: string | null;
  description?: string | null;
  price_label?: string | null;
  dietary_tag?: DietaryTag | null;
  is_popular?: boolean;
  image_url?: string | null;
  is_active?: boolean;
  display_order?: number;
}): Promise<MenuActionResult<MenuItem>> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message:
        context.status === "suspended"
          ? "Your restaurant membership has been paused."
          : "Authentication required.",
    };
  }
  if (!canManageMenu(context.profile.role)) {
    return {
      ok: false,
      message: "Only owners or managers can update the menu.",
    };
  }

  const parsed = menuItemSchema.safeParse({
    name: payload.name,
    category_id: payload.category_id,
    description: payload.description ?? undefined,
    price_label: payload.price_label ?? undefined,
    dietary_tag: payload.dietary_tag ?? null,
    is_popular: payload.is_popular ?? false,
    is_active: payload.is_active ?? true,
    display_order: payload.display_order ?? 0,
  });
  const imageCheck = optionalImageUrlSchema.safeParse(payload.image_url);

  if (!parsed.success || !imageCheck.success) {
    return {
      ok: false,
      message:
        (!parsed.success && parsed.error.issues[0]?.message) ||
        (!imageCheck.success && imageCheck.error.issues[0]?.message) ||
        "Invalid dish details.",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client unavailable." };
  }

  if (parsed.data.category_id) {
    const { data: cat } = await supabase
      .from("menu_categories")
      .select("id")
      .eq("id", parsed.data.category_id)
      .eq("restaurant_id", context.restaurant.id)
      .maybeSingle();

    if (!cat) {
      return { ok: false, message: "Selected category does not exist." };
    }
  }

  let { data, error } = await supabase
    .from("menu_items")
    .insert({
      restaurant_id: context.restaurant.id,
      name: parsed.data.name,
      category_id: parsed.data.category_id,
      description: parsed.data.description,
      price_label: parsed.data.price_label ?? null,
      dietary_tag: parsed.data.dietary_tag ?? null,
      is_popular: parsed.data.is_popular ?? false,
      image_url: imageCheck.data,
      is_active: parsed.data.is_active,
      display_order: parsed.data.display_order,
    })
    .select("*")
    .single();

  if (error?.code === "42703") {
    const legacy = await supabase
      .from("menu_items")
      .insert({
        restaurant_id: context.restaurant.id,
        name: parsed.data.name,
        category_id: parsed.data.category_id,
        description: parsed.data.description,
        image_url: imageCheck.data,
        is_active: parsed.data.is_active,
        display_order: parsed.data.display_order,
      })
      .select("*")
      .single();
    data = legacy.data;
    error = legacy.error;
  }

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Failed to create dish." };
  }

  revalidateMenuRoutes(context.restaurant.slug);
  return {
    ok: true,
    message: `Dish "${data.name}" added to your menu.`,
    data: data as MenuItem,
  };
}

export async function createMenuItemsBulkAction(payload: {
  category_id: string | null;
  items: Array<{
    name: string;
    price_label?: string | null;
    description?: string | null;
  }>;
  starting_order?: number;
}): Promise<MenuActionResult<MenuItem[]>> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message:
        context.status === "suspended"
          ? "Your restaurant membership has been paused."
          : "Authentication required.",
    };
  }
  if (!canManageMenu(context.profile.role)) {
    return {
      ok: false,
      message: "Only owners or managers can update the menu.",
    };
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return { ok: false, message: "Enter at least one dish name to import." };
  }

  if (payload.items.length > 100) {
    return {
      ok: false,
      message: "You can bulk-add up to 100 dishes per batch.",
    };
  }

  let validatedCategoryId: string | null = null;
  if (payload.category_id) {
    const catCheck = uuidSchema.safeParse(payload.category_id);
    if (!catCheck.success) {
      return { ok: false, message: "Invalid category selected." };
    }
    validatedCategoryId = catCheck.data;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client unavailable." };
  }

  if (validatedCategoryId) {
    const { data: cat } = await supabase
      .from("menu_categories")
      .select("id")
      .eq("id", validatedCategoryId)
      .eq("restaurant_id", context.restaurant.id)
      .maybeSingle();

    if (!cat) {
      return { ok: false, message: "Selected category does not exist." };
    }
  }

  const baseOrder = Math.max(0, Math.floor(payload.starting_order ?? 1));
  const rowsToInsert: Array<{
    restaurant_id: string;
    category_id: string | null;
    name: string;
    price_label: string | null;
    description: string | null;
    image_url: null;
    is_active: boolean;
    display_order: number;
  }> = [];

  for (let i = 0; i < payload.items.length; i += 1) {
    const raw = payload.items[i];
    const parsed = menuItemSchema.safeParse({
      name: raw?.name,
      category_id: validatedCategoryId,
      price_label: raw?.price_label ?? undefined,
      description: raw?.description ?? undefined,
      is_active: true,
      display_order: baseOrder + i,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: `Line ${i + 1}: ${parsed.error.issues[0]?.message ?? "Invalid dish name."}`,
      };
    }

    rowsToInsert.push({
      restaurant_id: context.restaurant.id,
      category_id: parsed.data.category_id,
      name: parsed.data.name,
      price_label: parsed.data.price_label ?? null,
      description: parsed.data.description,
      image_url: null,
      is_active: true,
      display_order: parsed.data.display_order,
    });
  }

  let { data, error } = await supabase
    .from("menu_items")
    .insert(rowsToInsert)
    .select("*");

  if (error?.code === "42703") {
    const legacy = await supabase
      .from("menu_items")
      .insert(
        rowsToInsert.map((item) => ({
          restaurant_id: item.restaurant_id,
          category_id: item.category_id,
          name: item.name,
          description: item.description,
          image_url: item.image_url,
          is_active: item.is_active,
          display_order: item.display_order,
        })),
      )
      .select("*");
    data = legacy.data;
    error = legacy.error;
  }

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Failed to import dishes." };
  }

  revalidateMenuRoutes(context.restaurant.slug);
  return {
    ok: true,
    message: `Added ${data.length} ${data.length === 1 ? "dish" : "dishes"} to your menu.`,
    data: data as MenuItem[],
  };
}

export async function updateMenuItemAction(payload: {
  id: string;
  name: string;
  category_id: string | null;
  description?: string | null;
  price_label?: string | null;
  dietary_tag?: DietaryTag | null;
  is_popular?: boolean;
  image_url?: string | null;
  is_active: boolean;
  display_order: number;
}): Promise<MenuActionResult<MenuItem>> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message:
        context.status === "suspended"
          ? "Your restaurant membership has been paused."
          : "Authentication required.",
    };
  }
  if (!canManageMenu(context.profile.role)) {
    return {
      ok: false,
      message: "Only owners or managers can update the menu.",
    };
  }

  const idCheck = uuidSchema.safeParse(payload.id);
  const parsed = menuItemSchema.safeParse({
    name: payload.name,
    category_id: payload.category_id,
    description: payload.description ?? undefined,
    price_label: payload.price_label ?? undefined,
    dietary_tag: payload.dietary_tag ?? null,
    is_popular: payload.is_popular ?? false,
    is_active: payload.is_active,
    display_order: payload.display_order,
  });
  const imageCheck = optionalImageUrlSchema.safeParse(payload.image_url);

  if (!idCheck.success || !parsed.success || !imageCheck.success) {
    return {
      ok: false,
      message:
        (!idCheck.success && idCheck.error.issues[0]?.message) ||
        (!parsed.success && parsed.error.issues[0]?.message) ||
        (!imageCheck.success && imageCheck.error.issues[0]?.message) ||
        "Invalid dish details.",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client unavailable." };
  }

  if (parsed.data.category_id) {
    const { data: cat } = await supabase
      .from("menu_categories")
      .select("id")
      .eq("id", parsed.data.category_id)
      .eq("restaurant_id", context.restaurant.id)
      .maybeSingle();

    if (!cat) {
      return { ok: false, message: "Selected category does not exist." };
    }
  }

  let { data, error } = await supabase
    .from("menu_items")
    .update({
      name: parsed.data.name,
      category_id: parsed.data.category_id,
      description: parsed.data.description,
      price_label: parsed.data.price_label ?? null,
      dietary_tag: parsed.data.dietary_tag ?? null,
      is_popular: parsed.data.is_popular ?? false,
      image_url: imageCheck.data,
      is_active: parsed.data.is_active,
      display_order: parsed.data.display_order,
    })
    .eq("id", idCheck.data)
    .eq("restaurant_id", context.restaurant.id)
    .select("*")
    .single();

  if (error?.code === "42703") {
    const legacy = await supabase
      .from("menu_items")
      .update({
        name: parsed.data.name,
        category_id: parsed.data.category_id,
        description: parsed.data.description,
        image_url: imageCheck.data,
        is_active: parsed.data.is_active,
        display_order: parsed.data.display_order,
      })
      .eq("id", idCheck.data)
      .eq("restaurant_id", context.restaurant.id)
      .select("*")
      .single();
    data = legacy.data;
    error = legacy.error;
  }

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Failed to update dish." };
  }

  revalidateMenuRoutes(context.restaurant.slug);
  return {
    ok: true,
    message: `Updated "${data.name}".`,
    data: data as MenuItem,
  };
}

export async function toggleMenuItemActiveAction(payload: {
  id: string;
  is_active: boolean;
}): Promise<MenuActionResult<MenuItem>> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message:
        context.status === "suspended"
          ? "Your restaurant membership has been paused."
          : "Authentication required.",
    };
  }
  if (!canManageMenu(context.profile.role)) {
    return {
      ok: false,
      message: "Only owners or managers can update the menu.",
    };
  }

  const idCheck = uuidSchema.safeParse(payload.id);
  if (!idCheck.success) {
    return { ok: false, message: "Invalid item ID." };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client unavailable." };
  }

  const { data, error } = await supabase
    .from("menu_items")
    .update({ is_active: payload.is_active })
    .eq("id", idCheck.data)
    .eq("restaurant_id", context.restaurant.id)
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Failed to update status." };
  }

  revalidateMenuRoutes(context.restaurant.slug);
  return {
    ok: true,
    message: data.is_active
      ? `"${data.name}" is now visible to diners.`
      : `"${data.name}" hidden from diners.`,
    data: data as MenuItem,
  };
}

export async function deleteMenuItemAction(
  itemId: string,
): Promise<MenuActionResult> {
  const context = await getAuthenticatedAdminContext();
  if (context.status !== "ready") {
    return {
      ok: false,
      message:
        context.status === "suspended"
          ? "Your restaurant membership has been paused."
          : "Authentication required.",
    };
  }
  if (!canManageMenu(context.profile.role)) {
    return {
      ok: false,
      message: "Only owners or managers can update the menu.",
    };
  }

  const idCheck = uuidSchema.safeParse(itemId);
  if (!idCheck.success) {
    return { ok: false, message: "Invalid item ID." };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "Supabase client unavailable." };
  }

  const { error } = await supabase
    .from("menu_items")
    .delete()
    .eq("id", idCheck.data)
    .eq("restaurant_id", context.restaurant.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateMenuRoutes(context.restaurant.slug);
  return { ok: true, message: "Menu item deleted." };
}
