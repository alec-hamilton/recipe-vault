import { anthropic } from "@ai-sdk/anthropic";
import { generateText, Output } from "ai";
import { z } from "zod";
import type { ParsedIngredient, ParsedRecipe } from "../../../schemas/parsed-recipe.ts";

const aisles = [
  "Fresh Fruit, Veg & Flowers",
  "Meat & Fish",
  "Dairy, Eggs & Chilled",
  "Bakery",
  "Tins, Cans & Packets",
  "Spices & Condiments",
  "Frozen",
  "Other",
] as const;

const ingredientSchema = z.object({
  ingredients: z.array(
    z.object({
      index: z.number(),
      name: z.string(),
      quantity: z.number().optional(),
      unit: z.string().optional(),
      preparation: z.string().optional(),
      aisle: z.enum(aisles),
    }),
  ),
});

const system = `You are an ingredient parser. For each numbered ingredient string, extract:
- quantity: numeric value (convert fractions to decimals, e.g. 1/2 → 0.5)
- unit: unit of measure (e.g. ml, g, tsp, tbsp, cups, bunch, can). "pinch", "handful", "bunch", "can", "tin", "clove" are units
- name: the ingredient including essential descriptors that affect what you buy or use. Keep size (small, large), form (dried, canned, fresh, pitted), colour (black, green), and type qualifiers (e.g. "small bunch of parsley" → "parsley", unit: "small bunch"). Never strip words that change what the ingredient IS
- preparation: how to prepare AFTER purchasing (e.g. "finely chopped", "crushed", "drained", "to serve")
- aisle: assign exactly one of these supermarket aisles: "Fresh Fruit, Veg & Flowers", "Meat & Fish", "Dairy, Eggs & Chilled", "Bakery", "Tins, Cans & Packets", "Spices & Condiments", "Frozen", "Other"

Examples:
- "400g can chopped tomatoes" → quantity: 400, unit: "g", name: "canned chopped tomatoes", aisle: "Tins, Cans & Packets"
- "2 large garlic cloves, crushed" → quantity: 2, unit: "clove", name: "large garlic", preparation: "crushed", aisle: "Fresh Fruit, Veg & Flowers"
- "½ small bunch of parsley, finely chopped" → quantity: 0.5, unit: "bunch", name: "small parsley", preparation: "finely chopped", aisle: "Fresh Fruit, Veg & Flowers"
- "5 anchovy fillets, finely chopped" → quantity: 5, name: "anchovy fillets", preparation: "finely chopped", aisle: "Tins, Cans & Packets"
- "120g pitted black olives" → quantity: 120, unit: "g", name: "pitted black olives", aisle: "Tins, Cans & Packets"
- "250g chicken breast" → quantity: 250, unit: "g", name: "chicken breast", aisle: "Meat & Fish"
- "200ml double cream" → quantity: 200, unit: "ml", name: "double cream", aisle: "Dairy, Eggs & Chilled"

Strip parenthetical tips, serving suggestions, and editorial notes like "(optional)" — extract only the ingredient data from them if relevant.`;

export async function parseIngredients(
  rawIngredients: string[],
): Promise<ParsedIngredient[]> {
  const prompt = rawIngredients.map((text, i) => `${i}: ${text}`).join("\n");

  const { output } = await generateText({
    model: anthropic("claude-haiku-4-5-20251001"),
    output: Output.object({ schema: ingredientSchema }),
    system,
    prompt,
  });

  if (!output) {
    throw new Error("Failed to parse ingredients: no structured output returned");
  }

  const byIndex = new Map(output.ingredients.map((ing) => [ing.index, ing]));

  return rawIngredients.map((raw, i) => {
    const parsed = byIndex.get(i);
    if (!parsed) {
      return { raw_text: raw, position: i };
    }
    const ingredient: ParsedIngredient = {
      raw_text: raw,
      position: i,
    };
    if (parsed.name) ingredient.name = parsed.name;
    if (parsed.quantity !== undefined) ingredient.quantity = parsed.quantity;
    if (parsed.unit) ingredient.unit = parsed.unit;
    if (parsed.preparation) ingredient.preparation = parsed.preparation;
    ingredient.aisle = parsed.aisle;
    return ingredient;
  });
}

export async function enrichIngredients(
  recipe: ParsedRecipe,
): Promise<ParsedRecipe> {
  try {
    const enriched = await parseIngredients(
      recipe.ingredients.map((ing) => ing.raw_text),
    );
    return { ...recipe, ingredients: enriched };
  } catch (err) {
    console.error("Ingredient parsing failed, returning raw ingredients:", err);
    return recipe;
  }
}
