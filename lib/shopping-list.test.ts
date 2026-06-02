import { describe, expect, it } from "vitest";
import type { ShoppingListData } from "@/queries/use-shopping-list";
import {
  ADDED_BY_YOU,
  aisleProgress,
  buildShoppingItems,
  totalProgress,
} from "./shopping-list";

const TEST_AISLES = [
  "Fresh Fruit & Vegetables",
  "Meat & Fish",
  "Dairy, Eggs & Chilled",
  "Bakery",
  "Tins, Cans & Packets",
  "Oils & Spices",
  "Condiments & Sauces",
  "Frozen",
  "Household",
  "Alcohol",
  "Baking",
  "Pasta, Rice & Grains",
  "Other",
];

function getAisle(
  result: ReturnType<typeof buildShoppingItems>,
  aisle: string,
) {
  const items = result.get(aisle);
  if (items === undefined) throw new Error(`Aisle "${aisle}" not found`);
  return items;
}

describe("buildShoppingItems", () => {
  it("returns a single item from a single recipe", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          recipe_id: "r1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "onion",
                raw_text: "1 onion",
                quantity: 1,
                quantity_max: null,
                unit: null,
                aisle: { name: "Fresh Fruit & Vegetables" },
              },
            },
          ],
        },
      ],
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = buildShoppingItems(list, TEST_AISLES);
    const items = getAisle(result, "Fresh Fruit & Vegetables");

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      displayName: "onion",
      quantity: "1",
      isTicked: false,
    });
  });

  it("keeps same-name items as separate rows", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          recipe_id: "r1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "garlic",
                raw_text: "2 cloves garlic",
                quantity: 2,
                quantity_max: null,
                unit: "clove",
                aisle: { name: "Fresh Fruit & Vegetables" },
              },
            },
          ],
        },
        {
          id: "recipe-2",
          recipe_id: "r2",
          shopping_list_items: [
            {
              id: "item-2",
              is_ticked: false,
              ingredient: {
                name: "garlic",
                raw_text: "3 cloves garlic",
                quantity: 3,
                quantity_max: null,
                unit: "clove",
                aisle: { name: "Fresh Fruit & Vegetables" },
              },
            },
          ],
        },
      ],
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = buildShoppingItems(list, TEST_AISLES);
    const items = getAisle(result, "Fresh Fruit & Vegetables");

    expect(items).toHaveLength(2);
  });

  it("formats quantity with unit", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          recipe_id: "r1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "butter",
                raw_text: "100g butter",
                quantity: 100,
                quantity_max: null,
                unit: "g",
                aisle: { name: "Dairy, Eggs & Chilled" },
              },
            },
          ],
        },
      ],
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = buildShoppingItems(list, TEST_AISLES);
    const items = getAisle(result, "Dairy, Eggs & Chilled");

    expect(items[0].quantity).toBe("100 g");
  });

  it("formats quantity ranges", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          recipe_id: "r1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "garlic",
                raw_text: "2-3 cloves garlic",
                quantity: 2,
                quantity_max: 3,
                unit: "clove",
                aisle: { name: "Fresh Fruit & Vegetables" },
              },
            },
          ],
        },
      ],
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = buildShoppingItems(list, TEST_AISLES);
    const items = getAisle(result, "Fresh Fruit & Vegetables");

    expect(items[0].quantity).toBe("2–3 cloves");
  });

  it("leaves quantity empty when item has no quantity", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          recipe_id: "r1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "salt",
                raw_text: "salt to taste",
                quantity: null,
                quantity_max: null,
                unit: null,
                aisle: { name: "Oils & Spices" },
              },
            },
          ],
        },
      ],
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = buildShoppingItems(list, TEST_AISLES);
    const items = getAisle(result, "Oils & Spices");

    expect(items[0].quantity).toBe("");
  });

  it("groups custom items into the 'Added by you' section in insertion order", () => {
    const list = {
      shopping_list_recipes: [],
      shopping_list_custom_items: [
        {
          id: "custom-2",
          name: "bread",
          is_ticked: true,
          added_at: "2026-06-02T10:05:00Z",
        },
        {
          id: "custom-1",
          name: "milk",
          is_ticked: false,
          added_at: "2026-06-02T10:00:00Z",
        },
      ],
    } as unknown as ShoppingListData;

    const result = buildShoppingItems(list, TEST_AISLES);
    const added = getAisle(result, ADDED_BY_YOU);

    expect(added).toHaveLength(2);
    // sorted by added_at ascending (oldest first), not alphabetically
    expect(added[0]).toMatchObject({
      displayName: "milk",
      itemId: "custom-1",
      isTicked: false,
      quantity: "",
      aisle: ADDED_BY_YOU,
      source: "custom",
    });
    expect(added[1]).toMatchObject({
      displayName: "bread",
      itemId: "custom-2",
      isTicked: true,
      source: "custom",
    });
  });

  it("orders the 'Added by you' section ahead of aisle sections", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          recipe_id: "r1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "onion",
                raw_text: "1 onion",
                quantity: 1,
                quantity_max: null,
                unit: null,
                aisle: { name: "Fresh Fruit & Vegetables" },
              },
            },
          ],
        },
      ],
      shopping_list_custom_items: [
        {
          id: "custom-1",
          name: "milk",
          is_ticked: false,
          added_at: "2026-06-02T10:00:00Z",
        },
      ],
    } as unknown as ShoppingListData;

    const result = buildShoppingItems(list, TEST_AISLES);

    expect([...result.keys()]).toEqual([
      ADDED_BY_YOU,
      "Fresh Fruit & Vegetables",
    ]);
  });

  it("sorts items alphabetically within an aisle", () => {
    const list = {
      shopping_list_recipes: [
        {
          id: "recipe-1",
          recipe_id: "r1",
          shopping_list_items: [
            {
              id: "item-1",
              is_ticked: false,
              ingredient: {
                name: "tomato",
                raw_text: "tomato",
                quantity: null,
                quantity_max: null,
                unit: null,
                aisle: { name: "Fresh Fruit & Vegetables" },
              },
            },
            {
              id: "item-2",
              is_ticked: false,
              ingredient: {
                name: "avocado",
                raw_text: "avocado",
                quantity: null,
                quantity_max: null,
                unit: null,
                aisle: { name: "Fresh Fruit & Vegetables" },
              },
            },
          ],
        },
      ],
      shopping_list_custom_items: [],
    } as unknown as ShoppingListData;

    const result = buildShoppingItems(list, TEST_AISLES);
    const items = getAisle(result, "Fresh Fruit & Vegetables");

    expect(items[0].displayName).toBe("avocado");
    expect(items[1].displayName).toBe("tomato");
  });
});

describe("aisleProgress", () => {
  it("counts ticked and total items", () => {
    const items = [
      {
        displayName: "a",
        itemId: "1",
        isTicked: true,
        quantity: "",
        aisle: "Frozen",
        source: "recipe" as const,
      },
      {
        displayName: "b",
        itemId: "2",
        isTicked: false,
        quantity: "",
        aisle: "Frozen",
        source: "recipe" as const,
      },
      {
        displayName: "c",
        itemId: "3",
        isTicked: true,
        quantity: "",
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
            itemId: "1",
            isTicked: true,
            quantity: "",
            aisle: "Frozen",
            source: "recipe" as const,
          },
          {
            displayName: "b",
            itemId: "2",
            isTicked: false,
            quantity: "",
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
            itemId: "3",
            isTicked: true,
            quantity: "",
            aisle: "Bakery",
            source: "recipe" as const,
          },
        ],
      ],
    ]);

    expect(totalProgress(grouped)).toEqual({ ticked: 2, total: 3 });
  });
});
