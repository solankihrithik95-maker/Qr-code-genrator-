"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  ListPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { formatPriceDisplay } from "@/lib/themes/menu-themes";
import { uploadRestaurantAsset } from "@/lib/supabase/storage";
import { cn } from "@/lib/utils/cn";
import { parseBulkMenuLinesWithPrices } from "@/lib/utils/menu-bulk";
import {
  DIETARY_TAGS,
  type DietaryTag,
  type MenuCategory,
  type MenuItem,
} from "@/types/domain";
import {
  createCategoryAction,
  createMenuItemAction,
  createMenuItemsBulkAction,
  deleteCategoryAction,
  deleteMenuItemAction,
  toggleMenuItemActiveAction,
  updateCategoryAction,
  updateMenuItemAction,
} from "@/app/dashboard/menu/actions";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  StatusBanner,
} from "@/components/ui";

interface MenuManagerProps {
  restaurantId: string;
  initialCategories: MenuCategory[];
  initialItems: MenuItem[];
}

export function MenuManager({
  restaurantId,
  initialCategories,
  initialItems,
}: MenuManagerProps) {
  const router = useRouter();

  const [categories, setCategories] = useState<MenuCategory[]>(initialCategories);
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [selectedCategoryFilter, setSelectedCategoryFilter] =
    useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [banner, setBanner] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  // Category creation & editing state
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [editingCategoryOrder, setEditingCategoryOrder] = useState(0);
  const [busyCategoryId, setBusyCategoryId] = useState<string | null>(null);

  // Item modal/drawer state
  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemName, setItemName] = useState("");
  const [itemCategoryId, setItemCategoryId] = useState<string>("");
  const [itemPriceLabel, setItemPriceLabel] = useState("");
  const [itemDietaryTag, setItemDietaryTag] = useState<DietaryTag>("veg");
  const [itemIsPopular, setItemIsPopular] = useState(false);
  const [itemDescription, setItemDescription] = useState("");
  const [itemImageUrl, setItemImageUrl] = useState<string | null>(null);
  const [itemIsActive, setItemIsActive] = useState(true);
  const [itemDisplayOrder, setItemDisplayOrder] = useState(0);
  const [savingItem, setSavingItem] = useState(false);
  const [uploadingItemImage, setUploadingItemImage] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  // Bulk dish importer state
  const [bulkFormOpen, setBulkFormOpen] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState<string>("");
  const [bulkText, setBulkText] = useState("");
  const [savingBulk, setSavingBulk] = useState(false);

  const parsedBulkDishes = useMemo(
    () => parseBulkMenuLinesWithPrices(bulkText),
    [bulkText],
  );

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  const itemCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const key = item.category_id ?? "uncategorized";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        selectedCategoryFilter === "all"
          ? true
          : selectedCategoryFilter === "uncategorized"
            ? item.category_id === null
            : item.category_id === selectedCategoryFilter;

      if (!matchesCategory) return false;
      if (!query) return true;

      return (
        item.name.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query)
      );
    });
  }, [items, searchQuery, selectedCategoryFilter]);

  function openNewItemForm() {
    setEditingItemId(null);
    setItemName("");
    setItemCategoryId(
      selectedCategoryFilter !== "all" && selectedCategoryFilter !== "uncategorized"
        ? selectedCategoryFilter
        : (categories[0]?.id ?? ""),
    );
    setItemPriceLabel("");
    setItemDietaryTag("veg");
    setItemIsPopular(false);
    setItemDescription("");
    setItemImageUrl(null);
    setItemIsActive(true);
    setItemDisplayOrder(items.length + 1);
    setBulkFormOpen(false);
    setItemFormOpen(true);
  }

  function openBulkImportForm() {
    setItemFormOpen(false);
    setBulkCategoryId(
      selectedCategoryFilter !== "all" && selectedCategoryFilter !== "uncategorized"
        ? selectedCategoryFilter
        : (categories[0]?.id ?? ""),
    );
    setBulkText("");
    setBulkFormOpen(true);
  }

  async function handleSaveBulkItems(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (parsedBulkDishes.length === 0) return;

    setBanner(null);
    setSavingBulk(true);
    try {
      const result = await createMenuItemsBulkAction({
        category_id: bulkCategoryId ? bulkCategoryId : null,
        items: parsedBulkDishes,
        starting_order: items.length + 1,
      });

      if (!result.ok || !result.data) {
        setBanner({ tone: "error", text: result.message });
        return;
      }

      setItems((prev) =>
        [...prev, ...result.data!].sort(
          (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name),
        ),
      );
      setBulkText("");
      setBulkFormOpen(false);
      setBanner({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setSavingBulk(false);
    }
  }

  function openEditItemForm(item: MenuItem) {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemCategoryId(item.category_id ?? "");
    setItemPriceLabel(item.price_label ?? "");
    setItemDietaryTag(item.dietary_tag ?? "veg");
    setItemIsPopular(Boolean(item.is_popular));
    setItemDescription(item.description ?? "");
    setItemImageUrl(item.image_url);
    setItemIsActive(item.is_active);
    setItemDisplayOrder(item.display_order);
    setItemFormOpen(true);
  }

  async function handleAddCategory(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    setBanner(null);
    setAddingCategory(true);
    try {
      const result = await createCategoryAction({
        name: newCategoryName,
        display_order: categories.length + 1,
      });

      if (!result.ok || !result.data) {
        setBanner({ tone: "error", text: result.message });
        return;
      }

      setCategories((prev) =>
        [...prev, result.data!].sort(
          (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name),
        ),
      );
      setNewCategoryName("");
      setBanner({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setAddingCategory(false);
    }
  }

  async function handleSaveCategoryEdit(categoryId: string) {
    setBanner(null);
    setBusyCategoryId(categoryId);
    try {
      const result = await updateCategoryAction({
        id: categoryId,
        name: editingCategoryName,
        display_order: editingCategoryOrder,
      });

      if (!result.ok || !result.data) {
        setBanner({ tone: "error", text: result.message });
        return;
      }

      setCategories((prev) =>
        prev
          .map((cat) => (cat.id === categoryId ? result.data! : cat))
          .sort(
            (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name),
          ),
      );
      setEditingCategoryId(null);
      setBanner({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setBusyCategoryId(null);
    }
  }

  async function handleDeleteCategory(category: MenuCategory) {
    const confirmed = window.confirm(
      `Delete category "${category.name}"? Any dishes inside it will move to Uncategorized.`,
    );
    if (!confirmed) return;

    setBanner(null);
    setBusyCategoryId(category.id);
    try {
      const result = await deleteCategoryAction(category.id);
      if (!result.ok) {
        setBanner({ tone: "error", text: result.message });
        return;
      }

      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      setItems((prev) =>
        prev.map((item) =>
          item.category_id === category.id ? { ...item, category_id: null } : item,
        ),
      );
      if (selectedCategoryFilter === category.id) {
        setSelectedCategoryFilter("all");
      }
      setBanner({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setBusyCategoryId(null);
    }
  }

  async function handleItemImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBanner(null);
    setUploadingItemImage(true);
    try {
      const uploaded = await uploadRestaurantAsset(restaurantId, "menu", file);
      if (!uploaded.ok) {
        setBanner({ tone: "error", text: uploaded.error });
        return;
      }
      setItemImageUrl(uploaded.publicUrl);
    } finally {
      setUploadingItemImage(false);
    }
  }

  async function handleSaveItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBanner(null);
    setSavingItem(true);

    try {
      const payload = {
        name: itemName,
        category_id: itemCategoryId ? itemCategoryId : null,
        price_label: itemPriceLabel.trim() || null,
        dietary_tag: itemDietaryTag,
        is_popular: itemIsPopular,
        description: itemDescription,
        image_url: itemImageUrl,
        is_active: itemIsActive,
        display_order: itemDisplayOrder,
      };

      const result = editingItemId
        ? await updateMenuItemAction({ id: editingItemId, ...payload })
        : await createMenuItemAction(payload);

      if (!result.ok || !result.data) {
        setBanner({ tone: "error", text: result.message });
        return;
      }

      if (editingItemId) {
        setItems((prev) =>
          prev
            .map((it) => (it.id === editingItemId ? result.data! : it))
            .sort(
              (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name),
            ),
        );
      } else {
        setItems((prev) =>
          [...prev, result.data!].sort(
            (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name),
          ),
        );
      }

      setItemFormOpen(false);
      setBanner({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setSavingItem(false);
    }
  }

  async function handleToggleActive(item: MenuItem) {
    setBanner(null);
    setBusyItemId(item.id);
    try {
      const result = await toggleMenuItemActiveAction({
        id: item.id,
        is_active: !item.is_active,
      });

      if (!result.ok || !result.data) {
        setBanner({ tone: "error", text: result.message });
        return;
      }

      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? result.data! : it)),
      );
      setBanner({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleDeleteItem(item: MenuItem) {
    const confirmed = window.confirm(`Delete "${item.name}" from your menu?`);
    if (!confirmed) return;

    setBanner(null);
    setBusyItemId(item.id);
    try {
      const result = await deleteMenuItemAction(item.id);
      if (!result.ok) {
        setBanner({ tone: "error", text: result.message });
        return;
      }

      setItems((prev) => prev.filter((it) => it.id !== item.id));
      setBanner({ tone: "success", text: result.message });
      router.refresh();
    } finally {
      setBusyItemId(null);
    }
  }

  return (
    <div className="space-y-6">
      {banner && <StatusBanner tone={banner.tone}>{banner.text}</StatusBanner>}

      {/* Categories Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderPlus className="h-5 w-5 text-brand" />
            Menu Categories
          </CardTitle>
          <CardDescription>
            Organize dishes into clear sections (e.g., South Indian Specials, Pav
            Bhaji, Indo-Chinese) so diners find what they ate in seconds.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={handleAddCategory}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <Input
                label="New Category Name"
                placeholder="e.g. South Indian Specials"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                required
              />
            </div>
            <Button type="submit" loading={addingCategory} size="md">
              <Plus className="h-4 w-4" />
              Add Category
            </Button>
          </form>

          {categories.length === 0 ? (
            <EmptyState
              icon={<FolderPlus className="h-5 w-5" />}
              title="No categories yet"
              description="Add your first category above to organize your menu items."
            />
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {categories.map((cat) => {
                const isEditing = editingCategoryId === cat.id;
                const isBusy = busyCategoryId === cat.id;
                const count = itemCountByCategory.get(cat.id) ?? 0;

                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={editingCategoryName}
                          onChange={(e) => setEditingCategoryName(e.target.value)}
                          className="min-h-9 flex-1 rounded-lg border border-border-strong bg-surface px-2.5 text-sm text-ink"
                          aria-label="Category name"
                        />
                        <input
                          type="number"
                          min={0}
                          value={editingCategoryOrder}
                          onChange={(e) =>
                            setEditingCategoryOrder(Number(e.target.value) || 0)
                          }
                          className="min-h-9 w-16 rounded-lg border border-border-strong bg-surface px-2 text-sm text-ink"
                          aria-label="Display order"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveCategoryEdit(cat.id)}
                          className="rounded-lg bg-brand p-2 text-white hover:bg-brand-hover"
                          aria-label="Save category"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategoryId(null)}
                          className="rounded-lg p-2 text-ink-muted hover:bg-surface-muted"
                          aria-label="Cancel edit"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {cat.name}
                          </p>
                          <p className="text-xs text-ink-subtle">
                            {count} {count === 1 ? "dish" : "dishes"} • Order{" "}
                            {cat.display_order}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryId(cat.id);
                              setEditingCategoryName(cat.name);
                              setEditingCategoryOrder(cat.display_order);
                            }}
                            className="rounded-lg p-2 text-ink-muted hover:bg-surface hover:text-ink"
                            aria-label={`Edit ${cat.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteCategory(cat)}
                            className="rounded-lg p-2 text-ink-muted hover:bg-red-50 hover:text-red-600"
                            aria-label={`Delete ${cat.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Menu Items Panel */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <UtensilsCrossed className="h-5 w-5 text-brand" />
              Dishes & Food Items ({items.length})
            </CardTitle>
            <CardDescription>
              Only active dishes appear on your public QR page. Toggle items off
              anytime when sold out or seasonal.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={openBulkImportForm}
              size="md"
            >
              <ListPlus className="h-4 w-4" />
              Bulk Add Dishes
            </Button>
            <Button type="button" onClick={openNewItemForm} size="md">
              <Plus className="h-4 w-4" />
              Add Dish
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Bulk Import Panel */}
          {bulkFormOpen && (
            <form
              onSubmit={handleSaveBulkItems}
              className="rounded-2xl border border-brand/30 bg-brand-soft/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-base font-semibold text-ink">
                    Bulk Add Dishes (1 per line)
                  </h4>
                  <p className="text-xs text-ink-muted">
                    Paste up to 100 dishes at once using <code>Dish | Price | Description</code>{" "}
                    or <code>Dish | Price</code> (e.g., <code>Masala Dosa | 80 | Crisp dosa</code>).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBulkFormOpen(false)}
                  className="rounded-lg p-1.5 text-ink-muted hover:bg-surface"
                  aria-label="Close bulk dish form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="bulk_category"
                  className="block text-sm font-medium text-ink"
                >
                  Category for all pasted dishes
                </label>
                <select
                  id="bulk_category"
                  value={bulkCategoryId}
                  onChange={(e) => setBulkCategoryId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bulk_dishes_text"
                    className="block text-sm font-medium text-ink"
                  >
                    Dish List
                  </label>
                  <Badge variant="brand">
                    {parsedBulkDishes.length}{" "}
                    {parsedBulkDishes.length === 1 ? "dish" : "dishes"} detected
                  </Badge>
                </div>
                <textarea
                  id="bulk_dishes_text"
                  rows={6}
                  required
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={"Masala Dosa | Crisp golden dosa with potato masala\nIdli Vada Sambar\nButter Pav Bhaji\nFilter Coffee"}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setBulkFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={savingBulk}
                  disabled={parsedBulkDishes.length === 0}
                >
                  Import {parsedBulkDishes.length}{" "}
                  {parsedBulkDishes.length === 1 ? "Dish" : "Dishes"}
                </Button>
              </div>
            </form>
          )}

          {/* Add/Edit Dish Panel */}
          {itemFormOpen && (
            <form
              onSubmit={handleSaveItem}
              className="rounded-2xl border border-brand/30 bg-brand-soft/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold text-ink">
                  {editingItemId ? "Edit Dish" : "Add New Dish"}
                </h4>
                <button
                  type="button"
                  onClick={() => setItemFormOpen(false)}
                  className="rounded-lg p-1.5 text-ink-muted hover:bg-surface"
                  aria-label="Close dish form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <Input
                    label="Dish Name"
                    required
                    placeholder="e.g. Masala Dosa"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                  />
                </div>

                <Input
                  label="Price (₹)"
                  placeholder="e.g. 80 or MRP"
                  value={itemPriceLabel}
                  onChange={(e) => setItemPriceLabel(e.target.value)}
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="dish_dietary"
                    className="block text-sm font-medium text-ink"
                  >
                    Dietary Tag
                  </label>
                  <select
                    id="dish_dietary"
                    value={itemDietaryTag}
                    onChange={(e) =>
                      setItemDietaryTag(e.target.value as DietaryTag)
                    }
                    className="min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  >
                    {DIETARY_TAGS.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag === "veg"
                          ? "Pure Veg"
                          : tag === "jain"
                            ? "Jain Available"
                            : tag === "egg"
                              ? "Egg"
                              : tag === "non_veg"
                                ? "Non-Veg"
                                : "None"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 items-end">
                <div className="space-y-1.5">
                  <label
                    htmlFor="dish_category"
                    className="block text-sm font-medium text-ink"
                  >
                    Category
                  </label>
                  <select
                    id="dish_category"
                    value={itemCategoryId}
                    onChange={(e) => setItemCategoryId(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemIsPopular}
                    onChange={(e) => setItemIsPopular(e.target.checked)}
                    className="h-4 w-4 accent-brand rounded"
                  />
                  Mark as Popular / Best Seller
                </label>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="dish_description"
                  className="block text-sm font-medium text-ink"
                >
                  Short Description (optional)
                </label>
                <textarea
                  id="dish_description"
                  rows={2}
                  maxLength={180}
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  placeholder="Crisp golden dosa stuffed with spiced potato bhaji, served with sambar & chutneys"
                  className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4">
                {itemImageUrl ? (
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={itemImageUrl}
                      alt={itemName || "Dish preview"}
                      className="h-16 w-16 rounded-xl object-cover border border-border-strong bg-surface"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setItemImageUrl(null)}
                    >
                      Remove Photo
                    </Button>
                  </div>
                ) : null}

                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted transition-colors">
                  <ImagePlus className="h-4 w-4 text-brand" />
                  <span>
                    {uploadingItemImage
                      ? "Uploading photo..."
                      : itemImageUrl
                        ? "Replace Dish Photo"
                        : "Upload Dish Photo"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingItemImage}
                    onChange={handleItemImageUpload}
                    className="sr-only"
                  />
                </label>

                <div className="w-28">
                  <Input
                    label="Order"
                    type="number"
                    min={0}
                    value={itemDisplayOrder}
                    onChange={(e) =>
                      setItemDisplayOrder(Number(e.target.value) || 0)
                    }
                  />
                </div>

                <label className="inline-flex items-center gap-2 pt-5 text-sm font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemIsActive}
                    onChange={(e) => setItemIsActive(e.target.checked)}
                    className="h-4 w-4 accent-brand rounded"
                  />
                  Active on QR menu
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setItemFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={savingItem}
                  disabled={uploadingItemImage}
                >
                  {editingItemId ? "Save Changes" : "Create Dish"}
                </Button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryFilter("all")}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                  selectedCategoryFilter === "all"
                    ? "bg-ink text-white"
                    : "bg-canvas text-ink-muted hover:bg-surface-muted",
                )}
              >
                All ({items.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryFilter(cat.id)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                    selectedCategoryFilter === cat.id
                      ? "bg-ink text-white"
                      : "bg-canvas text-ink-muted hover:bg-surface-muted",
                  )}
                >
                  {cat.name} ({itemCountByCategory.get(cat.id) ?? 0})
                </button>
              ))}
              {(itemCountByCategory.get("uncategorized") ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter("uncategorized")}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                    selectedCategoryFilter === "uncategorized"
                      ? "bg-ink text-white"
                      : "bg-canvas text-ink-muted hover:bg-surface-muted",
                  )}
                >
                  Uncategorized ({itemCountByCategory.get("uncategorized") ?? 0})
                </button>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                placeholder="Search dishes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-10 w-full rounded-xl border border-border-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {/* Item List */}
          {filteredItems.length === 0 ? (
            <EmptyState
              icon={<UtensilsCrossed className="h-5 w-5" />}
              title={items.length === 0 ? "No dishes added yet" : "No matching dishes"}
              description={
                items.length === 0
                  ? "Add your signature dishes so customers can select what they ate before generating a review."
                  : "Try clearing the search query or switching category filters."
              }
              action={
                items.length === 0 ? (
                  <Button type="button" onClick={openNewItemForm}>
                    <Plus className="h-4 w-4" />
                    Add First Dish
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredItems.map((item) => {
                const isBusy = busyItemId === item.id;
                const categoryName = item.category_id
                  ? categoryNameById.get(item.category_id) ?? "Uncategorized"
                  : "Uncategorized";

                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex gap-3.5 rounded-2xl border p-3.5 transition-colors",
                      item.is_active
                        ? "border-border-subtle bg-surface"
                        : "border-border-subtle bg-canvas/70 opacity-75",
                    )}
                  >
                    {item.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-20 w-20 shrink-0 rounded-xl object-cover border border-border-subtle bg-canvas"
                      />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink-subtle">
                        <UtensilsCrossed className="h-6 w-6" />
                      </div>
                    )}

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="truncate text-sm font-semibold text-ink">
                              {item.name}
                            </h4>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {formatPriceDisplay(item.price_label) && (
                              <span className="font-mono text-xs font-bold text-ink">
                                {formatPriceDisplay(item.price_label)}
                              </span>
                            )}
                            <Badge
                              variant={item.is_active ? "success" : "neutral"}
                            >
                              {item.is_active ? "Active" : "Hidden"}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-[11px] font-medium text-brand">
                          {categoryName}
                        </p>
                        {item.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border-subtle pt-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleActive(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
                        >
                          {item.is_active ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Hide
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5 text-emerald-700" />
                              Enable
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditItemForm(item)}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteItem(item)}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
