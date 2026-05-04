import { anthropic } from "@ai-sdk/anthropic";
import { generateText, Output } from "ai";
import { z } from "zod";
import type { ParsedRecipe } from "../../../schemas/parsed-recipe.ts";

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

const recipeExtractionSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  source_name: z.string().optional(),
  servings: z.number().int().optional(),
  prep_time_minutes: z.number().int().optional(),
  cook_time_minutes: z.number().int().optional(),
  ingredients: z.array(
    z.object({
      raw_text: z.string(),
      name: z.string().optional(),
      quantity: z.number().optional(),
      unit: z.string().optional(),
      preparation: z.string().optional(),
      aisle: z.enum(aisles),
    }),
  ),
  steps: z.array(
    z.object({
      instruction: z.string(),
    }),
  ),
});

const system = `You are a recipe extraction assistant. You are given one or more photographs of a recipe from a cookbook or printed page. Extract the complete recipe into structured data.

Rules:
- Extract the recipe title exactly as printed.
- If the cookbook name or author is visible, set source_name.
- Extract ALL ingredients in the order they appear. For each ingredient:
  - raw_text: the full line as written (e.g. "2 large garlic cloves, crushed")
  - name: the ingredient with essential descriptors (size, form, colour, type). Never strip words that change what the ingredient IS.
  - quantity: numeric value (convert fractions to decimals, e.g. 1/2 = 0.5, 1/4 = 0.25)
  - unit: unit of measure (e.g. ml, g, tsp, tbsp, cups, bunch, can, clove). "pinch", "handful", "bunch", "can", "tin", "clove" are units.
  - preparation: how to prepare AFTER purchasing (e.g. "finely chopped", "crushed", "drained", "to serve")
  - aisle: assign exactly one of these supermarket aisles: "Fresh Fruit, Veg & Flowers", "Meat & Fish", "Dairy, Eggs & Chilled", "Bakery", "Tins, Cans & Packets", "Spices & Condiments", "Frozen", "Other"
- Extract ALL steps in order. Each step should be a complete instruction.
- If the recipe spans multiple images, combine them into a single coherent recipe.
- Ignore advertisements, page numbers, unrelated sidebar content, and other recipes on the same page.
- If prep time, cook time, or servings are stated, extract them.

Aisle examples:
- "400g can chopped tomatoes" → aisle: "Tins, Cans & Packets"
- "2 large garlic cloves" → aisle: "Fresh Fruit, Veg & Flowers"
- "250g chicken breast" → aisle: "Meat & Fish"
- "200ml double cream" → aisle: "Dairy, Eggs & Chilled"
- "1 tsp ground cumin" → aisle: "Spices & Condiments"
- "sourdough loaf" → aisle: "Bakery"`;

export async function parseRecipeFromImages(
  base64Images: string[],
): Promise<ParsedRecipe> {
  const { output } = await generateText({
    model: anthropic("claude-sonnet-4-6"),
    output: Output.object({ schema: recipeExtractionSchema }),
    system,
    messages: [
      {
        role: "user",
        content: base64Images.map((img) => ({
          type: "image" as const,
          image: img,
        })),
      },
    ],
  });

  if (!output) {
    throw new Error("Failed to extract recipe: no structured output returned");
  }

  return {
    title: output.title,
    description: output.description,
    source_type: "photo",
    source_name: output.source_name,
    servings: output.servings,
    prep_time_minutes: output.prep_time_minutes,
    cook_time_minutes: output.cook_time_minutes,
    ingredients: output.ingredients.map((ing, i) => ({
      raw_text: ing.raw_text,
      name: ing.name,
      quantity: ing.quantity,
      unit: ing.unit,
      preparation: ing.preparation,
      aisle: ing.aisle,
      position: i,
    })),
    steps: output.steps.map((step, i) => ({
      instruction: step.instruction,
      position: i,
    })),
  };
}
