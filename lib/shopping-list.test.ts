import { describe, expect, it } from "vitest";
import type { ShoppingListData } from "@/queries/use-shopping-list";
import { aisleProgress, mergeItems, totalProgress } from "./shopping-list";

function getAisle(result: ReturnType<typeof mergeItems>, aisle: string) {
  const items = result.get(aisle);
  if (items === undefined) throw new Error(`Aisle "${aisle}" not found`);
  return items;
}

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
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = getAisle(result, "Fresh Fruit, Veg & Flowers");

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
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
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = getAisle(result, "Fresh Fruit, Veg & Flowers");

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
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = getAisle(result, "Spices & Condiments");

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
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = getAisle(result, "Dairy, Eggs & Chilled");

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
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = getAisle(result, "Spices & Condiments");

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
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const items = getAisle(result, "Spices & Condiments");

    expect(items[0].quantities).toEqual([]);
  });

  it("includes custom items in the correct aisle", () => {
    const list = {
      shopping_list_recipes: [],
      shopping_list_custom_items: [
        {
          id: "custom-1",
          name: "milk",
          aisle: "Dairy, Eggs & Chilled",
          is_ticked: false,
        },
        { id: "custom-2", name: "bread", aisle: "Bakery", is_ticked: true },
      ],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);

    const dairy = getAisle(result, "Dairy, Eggs & Chilled");
    expect(dairy).toHaveLength(1);
    expect(dairy[0]).toMatchObject({
      displayName: "milk",
      itemIds: ["custom-1"],
      isTicked: false,
      quantities: [],
      recipeCount: 0,
      source: "custom",
    });

    const bakery = getAisle(result, "Bakery");
    expect(bakery).toHaveLength(1);
    expect(bakery[0]).toMatchObject({
      displayName: "bread",
      source: "custom",
      isTicked: true,
    });
  });

  it("does not merge custom items with recipe items of the same name", () => {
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
                raw_text: "100g butter",
                quantity: 100,
                unit: "g",
                aisle: "Dairy, Eggs & Chilled",
              },
            },
          ],
        },
      ],
      shopping_list_custom_items: [
        {
          id: "custom-1",
          name: "butter",
          aisle: "Dairy, Eggs & Chilled",
          is_ticked: false,
        },
      ],
    } as unknown as ShoppingListData;

    const result = mergeItems(list);
    const dairy = getAisle(result, "Dairy, Eggs & Chilled");

    expect(dairy).toHaveLength(2);
    expect(dairy.find((i) => i.source === "recipe")).toBeDefined();
    expect(dairy.find((i) => i.source === "custom")).toBeDefined();
  });
});

describe("aisleProgress", () => {
  it("counts ticked and total items", () => {
    const items = [
      {
        displayName: "a",
        itemIds: ["1"],
        isTicked: true,
        quantities: [],
        recipeCount: 1,
        aisle: "Frozen",
        source: "recipe" as const,
      },
      {
        displayName: "b",
        itemIds: ["2"],
        isTicked: false,
        quantities: [],
        recipeCount: 1,
        aisle: "Frozen",
        source: "recipe" as const,
      },
      {
        displayName: "c",
        itemIds: ["3"],
        isTicked: true,
        quantities: [],
        recipeCount: 1,
        aisle: "Frozen",
        source: "recipe" as const,
      },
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
          {
            displayName: "a",
            itemIds: ["1"],
            isTicked: true,
            quantities: [],
            recipeCount: 1,
            aisle: "Frozen",
            source: "recipe" as const,
          },
          {
            displayName: "b",
            itemIds: ["2"],
            isTicked: false,
            quantities: [],
            recipeCount: 1,
            aisle: "Frozen",
            source: "recipe" as const,
          },
        ],
      ],
      [
        "Bakery",
        [
          {
            displayName: "c",
            itemIds: ["3"],
            isTicked: true,
            quantities: [],
            recipeCount: 1,
            aisle: "Bakery",
            source: "recipe" as const,
          },
        ],
      ],
    ]);

    expect(totalProgress(grouped)).toEqual({ ticked: 2, total: 3 });
  });
});
