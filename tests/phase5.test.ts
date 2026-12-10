import { describe, expect, it } from "vitest";
import { groupActiveItemsByCategory } from "@/components/customer/DishSelector";
import type { MenuCategory, MenuItem } from "@/types/domain";

describe("Phase 5: Public Customer QR Menu Grouping", () => {
  it("groups only active menu items under ordered categories and More Dishes", () => {
    const categories: MenuCategory[] = [
      { id: "c1", restaurant_id: "r1", name: "South Indian", display_order: 1 },
      { id: "c2", restaurant_id: "r1", name: "Empty Category", display_order: 2 },
    ];

    const items: MenuItem[] = [
      {
        id: "i1",
        restaurant_id: "r1",
        category_id: "c1",
        name: "Masala Dosa",
        description: "Crisp dosa",
        image_url: null,
        is_active: true,
        display_order: 1,
      },
      {
        id: "i2",
        restaurant_id: "r1",
        category_id: "c1",
        name: "Hidden Seasonal Dish",
        description: null,
        image_url: null,
        is_active: false,
        display_order: 2,
      },
      {
        id: "i3",
        restaurant_id: "r1",
        category_id: null,
        name: "Filter Coffee",
        description: null,
        image_url: null,
        is_active: true,
        display_order: 1,
      },
    ];

    const groups = groupActiveItemsByCategory(categories, items);

    expect(groups).toHaveLength(2);
    expect(groups[0]?.name).toBe("South Indian");
    expect(groups[0]?.items.map((i) => i.name)).toEqual(["Masala Dosa"]);
    expect(groups[1]?.name).toBe("More Dishes");
    expect(groups[1]?.items.map((i) => i.name)).toEqual(["Filter Coffee"]);
  });
});
