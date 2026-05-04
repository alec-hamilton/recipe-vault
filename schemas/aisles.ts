export const AISLES = [
  "Fresh Fruit, Veg & Flowers",
  "Meat & Fish",
  "Dairy, Eggs & Chilled",
  "Bakery",
  "Tins, Cans & Packets",
  "Spices & Condiments",
  "Frozen",
  "Other",
] as const;

export type Aisle = (typeof AISLES)[number];
