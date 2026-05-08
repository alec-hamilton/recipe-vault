import type { ShoppingListData } from "@/queries/use-shopping-list";
import { AISLES } from "@/schemas/aisles";

export type MergedItem = {
  displayName: string;
  itemIds: string[];
  isTicked: boolean;
  quantities: string[];
  recipeCount: number;
  aisle: string;
  source: "recipe" | "custom";
};

type FlatItem = {
  id: string;
  isTicked: boolean;
  shoppingListRecipeId: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  aisle: string;
};

function flattenCustomItems(list: ShoppingListData): MergedItem[] {
  return list.shopping_list_custom_items.map((item) => ({
    displayName: item.name,
    itemIds: [item.id],
    isTicked: item.is_ticked,
    quantities: [],
    recipeCount: 0,
    aisle: item.aisle,
    source: "custom" as const,
  }));
}

function flattenItems(list: ShoppingListData): FlatItem[] {
  const items: FlatItem[] = [];

  for (const recipe of list.shopping_list_recipes) {
    for (const item of recipe.shopping_list_items) {
      items.push({
        id: item.id,
        isTicked: item.is_ticked,
        shoppingListRecipeId: recipe.id,
        name: item.ingredient.name ?? item.ingredient.raw_text,
        quantity: item.ingredient.quantity,
        unit: item.ingredient.unit,
        aisle: item.ingredient.aisle,
      });
    }
  }

  return items;
}

function formatQuantity(quantity: number, unit: string | null): string {
  if (unit) return `${quantity} ${unit}`;
  return String(quantity);
}

function mergeQuantities(items: FlatItem[]): string[] {
  const byUnit = new Map<string, number>();

  for (const item of items) {
    if (item.quantity === null) continue;
    const key = item.unit ?? "";
    byUnit.set(key, (byUnit.get(key) ?? 0) + item.quantity);
  }

  const result: string[] = [];
  for (const [unit, total] of byUnit) {
    result.push(formatQuantity(total, unit || null));
  }

  return result;
}

export function mergeItems(list: ShoppingListData): Map<string, MergedItem[]> {
  const flat = flattenItems(list);

  const groups = new Map<string, FlatItem[]>();
  for (const item of flat) {
    const key = item.name.toLowerCase().trim();
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }

  const byAisle = new Map<string, MergedItem[]>();

  for (const group of groups.values()) {
    const first = group[0];
    const recipeIds = new Set(group.map((item) => item.shoppingListRecipeId));

    const merged: MergedItem = {
      displayName: first.name,
      itemIds: group.map((item) => item.id),
      isTicked: group.every((item) => item.isTicked),
      quantities: mergeQuantities(group),
      recipeCount: recipeIds.size,
      aisle: first.aisle,
      source: "recipe",
    };

    const aisleItems = byAisle.get(merged.aisle) ?? [];
    aisleItems.push(merged);
    byAisle.set(merged.aisle, aisleItems);
  }

  for (const item of flattenCustomItems(list)) {
    const aisleItems = byAisle.get(item.aisle) ?? [];
    aisleItems.push(item);
    byAisle.set(item.aisle, aisleItems);
  }

  const ordered = new Map<string, MergedItem[]>();
  for (const aisle of AISLES) {
    const items = byAisle.get(aisle);
    if (items) {
      items.sort((a, b) => a.displayName.localeCompare(b.displayName));
      ordered.set(aisle, items);
    }
  }

  return ordered;
}

export function aisleProgress(items: MergedItem[]): {
  ticked: number;
  total: number;
} {
  return {
    ticked: items.filter((item) => item.isTicked).length,
    total: items.length,
  };
}

export function totalProgress(grouped: Map<string, MergedItem[]>): {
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
