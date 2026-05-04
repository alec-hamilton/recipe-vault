import { describe, expect, it } from "vitest";
import type { ShoppingListData } from "@/queries/use-shopping-list";
import { mergeItems, aisleProgress, totalProgress } from "./shopping-list";

describe("mergeItems", () => {
  it("returns a single item from a single recipe", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "onion",
                raw_text: "1 onion",
                quantity: 1,
                unit: null,
                aisle: "Fresh Fruit, Veg & Flowers",
              },
            },
          ],
        },
      ],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = result.get("Fresh Fruit, Veg & Flowers");

    expect(items).toHaveLength(1);
    expect(items![0]).toMatchObject({
      displayName: "onion",
      quantities: ["1"],
      recipeCount: 1,
      isTicked: false,
    });
  });

  it("merges same-name items across recipes and sums quantities", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "garlic",
                raw_text: "2 cloves garlic",
                quantity: 2,
                unit: "cloves",
                aisle: "Fresh Fruit, Veg & Flowers",
              },
            },
          ],
        },
        {
          id: "recipe-2",
          shopping_list_items: [
            {
              id: "item-2",
              is_ticked: false,
              ingredient: {
                name: "garlic",
                raw_text: "3 cloves garlic",
                quantity: 3,
                unit: "cloves",
                aisle: "Fresh Fruit, Veg & Flowers",
              },
            },
          ],
        },
      ],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = result.get("Fresh Fruit, Veg & Flowers")!;

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      displayName: "garlic",
      quantities: ["5 cloves"],
      recipeCount: 2,
      itemIds: ["item-1", "item-2"],
    });
  });

  it("merges items case-insensitively", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "Olive Oil",
                raw_text: "1 tbsp Olive Oil",
                quantity: 1,
                unit: "tbsp",
                aisle: "Spices & Condiments",
              },
            },
            {
              id: "item-2",
              is_ticked: false,
              ingredient: {
                name: "olive oil",
                raw_text: "2 tbsp olive oil",
                quantity: 2,
                unit: "tbsp",
                aisle: "Spices & Condiments",
              },
            },
          ],
        },
      ],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = result.get("Spices & Condiments")!;

    expect(items).toHaveLength(1);
    expect(items[0].quantities).toEqual(["3 tbsp"]);
  });

  it("keeps quantities with different units separate", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "butter",
                raw_text: "2 tbsp butter",
                quantity: 2,
                unit: "tbsp",
                aisle: "Dairy, Eggs & Chilled",
              },
            },
            {
              id: "item-2",
              is_ticked: false,
              ingredient: {
                name: "butter",
                raw_text: "100 g butter",
                quantity: 100,
                unit: "g",
                aisle: "Dairy, Eggs & Chilled",
              },
            },
          ],
        },
      ],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = result.get("Dairy, Eggs & Chilled")!;

    expect(items).toHaveLength(1);
    expect(items[0].quantities).toHaveLength(2);
    expect(items[0].quantities).toContain("2 tbsp");
    expect(items[0].quantities).toContain("100 g");
  });

  it("is only ticked when every constituent item is ticked", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: true,
              ingredient: {
                name: "salt",
                raw_text: "salt",
                quantity: null,
                unit: null,
                aisle: "Spices & Condiments",
              },
            },
          ],
        },
        {
          id: "recipe-2",
          shopping_list_items: [
            {
              id: "item-2",
              is_ticked: false,
              ingredient: {
                name: "salt",
                raw_text: "salt",
                quantity: null,
                unit: null,
                aisle: "Spices & Condiments",
              },
            },
          ],
        },
      ],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = result.get("Spices & Condiments")!;

    expect(items[0].isTicked).toBe(false);
  });

  it("omits quantities when items have no quantity", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "salt",
                raw_text: "salt to taste",
                quantity: null,
                unit: null,
                aisle: "Spices & Condiments",
              },
            },
          ],
        },
      ],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = result.get("Spices & Condiments")!;

    expect(items[0].quantities).toEqual([]);
  });
});

describe("aisleProgress", () => {
  it("counts ticked and total items", () => {
    const items = [
      { displayName: "a", itemIds: ["1"], isTicked: true, quantities: [], recipeCount: 1, aisle: "Frozen" },
      { displayName: "b", itemIds: ["2"], isTicked: false, quantities: [], recipeCount: 1, aisle: "Frozen" },
      { displayName: "c", itemIds: ["3"], isTicked: true, quantities: [], recipeCount: 1, aisle: "Frozen" },
    ];

    expect(aisleProgress(items)).toEqual({ ticked: 2, total: 3 });
  });
});

describe("totalProgress", () => {
  it("sums progress across all aisles", () => {
    const grouped = new Map([
      [
        "Frozen",
        [
          { displayName: "a", itemIds: ["1"], isTicked: true, quantities: [], recipeCount: 1, aisle: "Frozen" },
          { displayName: "b", itemIds: ["2"], isTicked: false, quantities: [], recipeCount: 1, aisle: "Frozen" },
        ],
      ],
      [
        "Bakery",
        [
          { displayName: "c", itemIds: ["3"], isTicked: true, quantities: [], recipeCount: 1, aisle: "Bakery" },
        ],
      ],
    ]);

    expect(totalProgress(grouped)).toEqual({ ticked: 2, total: 3 });
  });
});
