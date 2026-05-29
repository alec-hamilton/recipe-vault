export const AISLES = [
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
] as const;

export type Aisle = (typeof AISLES)[number];
