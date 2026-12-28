"use client";

import { useMemo, useState } from "react";
import { Check, Search, Sparkles, UtensilsCrossed } from "lucide-react";
import { isIllustrativeMenuPhoto } from "@/lib/data/photo-credits";
import {
  formatPriceDisplay,
  MENU_THEME_PRESETS,
  type ResolvedMenuTheme,
} from "@/lib/themes/menu-themes";
import { cn } from "@/lib/utils/cn";
import type { DietaryTag, MenuCategory, MenuItem } from "@/types/domain";
import { EmptyState } from "@/components/ui";
import { MenuPhotoTile } from "./MenuPhotoTile";

export function groupActiveItemsByCategory(
  categories: MenuCategory[],
  items: MenuItem[],
): Array<{ id: string; name: string; items: MenuItem[] }> {
  const byCategory = new Map<string, MenuItem[]>();
  for (const item of items) {
    if (!item.is_active) continue;
    const key = item.category_id ?? "uncategorized";
    const list = byCategory.get(key) ?? [];
    list.push(item);
    byCategory.set(key, list);
  }

  const groups: Array<{ id: string; name: string; items: MenuItem[] }> = [];
  for (const cat of categories) {
    const catItems = byCategory.get(cat.id);
    if (catItems && catItems.length > 0) {
      groups.push({ id: cat.id, name: cat.name, items: catItems });
    }
  }

  const uncategorized = byCategory.get("uncategorized");
  if (uncategorized && uncategorized.length > 0) {
    groups.push({
      id: "uncategorized",
      name: groups.length > 0 ? "More Dishes" : "Menu",
      items: uncategorized,
    });
  }

  return groups;
}

function DietaryMark({ tag }: { tag?: DietaryTag | null }) {
  if (!tag || tag === "none") return null;

  if (tag === "veg" || tag === "jain") {
    return (
      <span className="inline-flex items-center gap-1">
        <span
          title={tag === "jain" ? "Pure Veg / Jain Available" : "Pure Veg"}
          className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border border-emerald-700 bg-white"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-700" />
        </span>
        {tag === "jain" && (
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
            Jain
          </span>
        )}
      </span>
    );
  }

  if (tag === "egg") {
    return (
      <span
        title="Contains Egg"
        className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border border-amber-600 bg-white"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
      </span>
    );
  }

  return (
    <span
      title="Non-Veg"
      className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border border-red-700 bg-white"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-red-700" />
    </span>
  );
}

export function DishSelector({
  categories,
  items,
  selectedIds,
  onToggleItem,
  theme = MENU_THEME_PRESETS.default,
}: {
  categories: MenuCategory[];
  items: MenuItem[];
  selectedIds: string[];
  onToggleItem: (itemId: string) => void;
  theme?: ResolvedMenuTheme;
}) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");
  const [onlyPopular, setOnlyPopular] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const groups = useMemo(
    () => groupActiveItemsByCategory(categories, items),
    [categories, items],
  );

  const popularCount = useMemo(
    () => items.filter((item) => item.is_active && item.is_popular).length,
    [items],
  );

  const hasIllustrativePhotos = useMemo(
    () =>
      items.some(
        (item) => item.is_active && isIllustrativeMenuPhoto(item.image_url),
      ),
    [items],
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const visibleGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return groups
      .filter((group) =>
        activeCategoryId === "all" ? true : group.id === activeCategoryId,
      )
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (onlyPopular && !item.is_popular) return false;
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            (item.description ?? "").toLowerCase().includes(q)
          );
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, activeCategoryId, onlyPopular, searchQuery]);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<UtensilsCrossed className="h-5 w-5" />}
        title="Menu dishes not added yet"
        description="You can still switch to Review Assistant or write directly on Google."
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      {items.length > 6 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-55" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${items.length} menu items (e.g. Dosa, Pav Bhaji, Juice)...`}
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.borderHex,
              color: theme.inkHex,
            }}
            className="min-h-11 w-full rounded-xl border pl-10 pr-4 text-sm placeholder:opacity-60 focus:outline-none shadow-xs"
          />
        </div>
      )}

      {/* Digital Menu Category Bar */}
      {(groups.length > 1 || popularCount > 0) && (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setActiveCategoryId("all");
              setOnlyPopular(false);
            }}
            style={
              activeCategoryId === "all" && !onlyPopular
                ? {
                    backgroundColor: theme.primaryHex,
                    color: theme.primaryText,
                    borderColor: theme.primaryHex,
                  }
                : {
                    backgroundColor: theme.surfaceBg,
                    color: theme.inkHex,
                    borderColor: theme.borderHex,
                  }
            }
            className="min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors cursor-pointer"
          >
            All ({items.filter((i) => i.is_active).length})
          </button>

          {popularCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setActiveCategoryId("all");
                setOnlyPopular((prev) => !prev);
              }}
              style={
                onlyPopular
                  ? {
                      backgroundColor: theme.accentHex,
                      color: "#FFFFFF",
                      borderColor: theme.accentHex,
                    }
                  : {
                      backgroundColor: theme.surfaceBg,
                      color: theme.inkHex,
                      borderColor: theme.borderHex,
                    }
              }
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full border px-4 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Best Sellers ({popularCount})
            </button>
          )}

          {groups.map((group) => {
            const active = activeCategoryId === group.id && !onlyPopular;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  setOnlyPopular(false);
                  setActiveCategoryId(group.id);
                }}
                style={
                  active
                    ? {
                        backgroundColor: theme.primaryHex,
                        color: theme.primaryText,
                        borderColor: theme.primaryHex,
                      }
                    : {
                        backgroundColor: theme.surfaceBg,
                        color: theme.inkHex,
                        borderColor: theme.borderHex,
                      }
                }
                className="min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors cursor-pointer"
              >
                {group.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Dish Cards grouped by themed section header bars */}
      {visibleGroups.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching dishes"
          description="Clear the search filter or select All categories."
        />
      ) : (
        (() => {
          let renderedPhotoCount = 0;
          return (
            <div className="space-y-5">
              {hasIllustrativePhotos && (
                <p
                  style={{ color: theme.mutedHex }}
                  className="px-0.5 text-[11px] leading-snug"
                >
                  Dish thumbnails labeled{" "}
                  <span className="font-semibold">Sample</span> are illustrative
                  photos; actual serving may vary.
                </p>
              )}

              {visibleGroups.map((group) => (
                <section key={group.id} className="space-y-2.5">
                  {/* Theme-colored category banner matching printed menu headers */}
                  <div
                    style={{
                      backgroundColor: theme.primaryHex,
                      color: theme.primaryText,
                    }}
                    className="flex items-center justify-between rounded-xl px-3.5 py-2 shadow-xs"
                  >
                    <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                      {group.name}
                    </h2>
                    <span className="text-[11px] font-medium opacity-85">
                      {group.items.length}{" "}
                      {group.items.length === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {group.items.map((item) => {
                      const isSelected = selectedSet.has(item.id);
                      const priceDisplay = formatPriceDisplay(item.price_label);
                      const prioritizeThumb =
                        Boolean(item.image_url) && renderedPhotoCount < 8;
                      if (item.image_url) {
                        renderedPhotoCount += 1;
                      }
                      const illustrative = isIllustrativeMenuPhoto(
                        item.image_url,
                      );

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onToggleItem(item.id)}
                          aria-pressed={isSelected}
                          style={{
                            backgroundColor: isSelected
                              ? theme.cardAltBg
                              : theme.surfaceBg,
                            borderColor: isSelected
                              ? theme.primaryHex
                              : theme.borderHex,
                            color: theme.inkHex,
                          }}
                          className={cn(
                            "flex min-h-16 w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer select-none shadow-2xs",
                            isSelected && "ring-2 ring-offset-0",
                          )}
                        >
                          {item.image_url ? (
                            <MenuPhotoTile
                              src={item.image_url}
                              alt={item.name}
                              width={56}
                              height={56}
                              prioritize={prioritizeThumb}
                              illustrative={illustrative}
                              showSampleBadge
                              theme={theme}
                              className="h-14 w-14 shrink-0 rounded-xl"
                            />
                          ) : null}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <DietaryMark tag={item.dietary_tag} />
                          <p className="text-sm font-semibold leading-snug">
                            {item.name}
                          </p>
                          {item.is_popular && (
                            <span
                              style={{
                                backgroundColor: theme.badgeBg,
                                color: theme.badgeText,
                              }}
                              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                            >
                              Popular
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p
                            style={{ color: theme.mutedHex }}
                            className="mt-0.5 line-clamp-2 text-xs"
                          >
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        {priceDisplay && (
                          <span
                            style={{ color: theme.primaryHex }}
                            className="font-mono text-sm font-bold"
                          >
                            {priceDisplay}
                          </span>
                        )}

                        <div
                          style={
                            isSelected
                              ? {
                                  backgroundColor: theme.primaryHex,
                                  borderColor: theme.primaryHex,
                                  color: theme.primaryText,
                                }
                              : {
                                  backgroundColor: theme.surfaceBg,
                                  borderColor: theme.borderHex,
                                }
                          }
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors"
                          aria-label={
                            isSelected ? "Selected for review" : "Select dish"
                          }
                        >
                          {isSelected && <Check className="h-4 w-4" />}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
              ))}
            </div>
          );
        })()
      )}
    </div>
  );
}
