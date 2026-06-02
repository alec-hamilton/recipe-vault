import { pluralizeUnit } from "@/lib/format";
import type { ShoppingListData } from "@/queries/use-shopping-list";

export const ADDED_BY_YOU = "Added by you";

export type ShoppingItem = {
  displayName: string;
  itemId: string;
  isTicked: boolean;
  quantity: string;
  aisle: string;
  source: "recipe" | "custom";
};

function formatQuantity(
  qty: number,
  qtyMax: number | null,
  unit: string | null,
): string {
  const value = qtyMax != null ? `${qty}–${qtyMax}` : String(qty);
  if (unit) return `${value} ${pluralizeUnit(unit, qty, qtyMax)}`;
  return value;
}

export function buildShoppingItems(
  list: ShoppingListData,
  aisleNames: string[],
): Map<string, ShoppingItem[]> {
  const byAisle = new Map<string, ShoppingItem[]>();

  for (const recipe of list.shopping_list_recipes) {
    for (const item of recipe.shopping_list_items) {
      const ing = item.ingredient;
      const aisle = ing.aisle.name;
      const row: ShoppingItem = {
        displayName: ing.name ?? ing.raw_text,
        itemId: item.id,
        isTicked: item.is_ticked,
        quantity:
          ing.quantity != null
            ? formatQuantity(ing.quantity, ing.quantity_max, ing.unit)
            : "",
        aisle,
        source: "recipe",
      };
      const items = byAisle.get(aisle) ?? [];
      items.push(row);
      byAisle.set(aisle, items);
    }
  }

  const customItems = [...list.shopping_list_custom_items]
    .sort((a, b) => a.added_at.localeCompare(b.added_at))
    .map<ShoppingItem>((item) => ({
      displayName: item.name,
      itemId: item.id,
      isTicked: item.is_ticked,
      quantity: "",
      aisle: ADDED_BY_YOU,
      source: "custom",
    }));

  const ordered = new Map<string, ShoppingItem[]>();
  if (customItems.length > 0) {
    ordered.set(ADDED_BY_YOU, customItems);
  }
  for (const aisle of aisleNames) {
    const items = byAisle.get(aisle);
    if (items) {
      items.sort((a, b) => a.displayName.localeCompare(b.displayName));
      ordered.set(aisle, items);
    }
  }

  return ordered;
}

export function aisleProgress(items: ShoppingItem[]): {
  ticked: number;
  total: number;
} {
  return {
    ticked: items.filter((item) => item.isTicked).length,
    total: items.length,
  };
}

export function totalProgress(grouped: Map<string, ShoppingItem[]>): {
  ticked: number;
  total: number;
} {
  let ticked = 0;
  let total = 0;
  for (const items of grouped.values()) {
    const progress = aisleProgress(items);
    ticked += progress.ticked;
    total += progress.total;
  }
  return { ticked, total };
}
