"use client";

import { useMemo, useState } from "react";
import { Check, Search, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { MenuCategory, MenuItem } from "@/types/domain";
import { EmptyState } from "@/components/ui";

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

export function DishSelector({
  categories,
  items,
  selectedIds,
  onToggleItem,
}: {
  categories: MenuCategory[];
  items: MenuItem[];
  selectedIds: string[];
  onToggleItem: (itemId: string) => void;
}) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const groups = useMemo(
    () => groupActiveItemsByCategory(categories, items),
    [categories, items],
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
        items: q
          ? group.items.filter(
              (item) =>
                item.name.toLowerCase().includes(q) ||
                (item.description ?? "").toLowerCase().includes(q),
            )
          : group.items,
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, activeCategoryId, searchQuery]);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<UtensilsCrossed className="h-5 w-5" />}
        title="Menu dishes not added yet"
        description="You can still continue below and share your honest experience directly on Google."
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Category Pills */}
      {groups.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveCategoryId("all")}
            className={cn(
              "min-h-10 shrink-0 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer",
              activeCategoryId === "all"
                ? "bg-ink text-white"
                : "border border-border-strong bg-surface text-ink-muted hover:text-ink",
            )}
          >
            All ({items.length})
          </button>
          {groups.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => setActiveCategoryId(group.id)}
              className={cn(
                "min-h-10 shrink-0 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer",
                activeCategoryId === group.id
                  ? "bg-ink text-white"
                  : "border border-border-strong bg-surface text-ink-muted hover:text-ink",
              )}
            >
              {group.name}
            </button>
          ))}
        </div>
      )}

      {/* Search when menu has many items */}
      {items.length > 8 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search what you ordered..."
            className="min-h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
        </div>
      )}

      {/* Dish Cards */}
      {visibleGroups.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching dishes"
          description="Try clearing your search or tap continue without selecting items."
        />
      ) : (
        <div className="space-y-5">
          {visibleGroups.map((group) => (
            <section key={group.id} className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                {group.name}
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {group.items.map((item) => {
                  const isSelected = selectedSet.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onToggleItem(item.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "flex min-h-16 w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors cursor-pointer select-none",
                        isSelected
                          ? "border-brand bg-brand-soft/60 ring-2 ring-brand/20"
                          : "border-border-subtle bg-surface hover:border-border-strong",
                      )}
                    >
                      {item.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          className="h-14 w-14 shrink-0 rounded-xl object-cover border border-border-subtle bg-canvas"
                        />
                      ) : (
                        <div
                          className={cn(
                            "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
                            isSelected
                              ? "bg-brand text-white"
                              : "bg-canvas text-ink-subtle",
                          )}
                        >
                          <UtensilsCrossed className="h-5 w-5" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink leading-snug">
                          {item.name}
                        </p>
                        {item.description && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors",
                          isSelected
                            ? "border-brand bg-brand text-white"
                            : "border-border-strong bg-surface text-transparent",
                        )}
                      >
                        <Check className="h-4 w-4" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
