import { z } from "zod";

export const parsedRecipeSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  image_url: z.string().optional(),
  source_url: z.string().optional(),
  source_type: z.enum(["url", "photo", "manual"]),
  source_name: z.string().optional(),
  servings: z.number().optional(),
  prep_time_minutes: z.number().optional(),
  cook_time_minutes: z.number().optional(),
  ingredients: z.array(
    z.object({
      raw_text: z.string(),
      name: z.string().optional(),
      quantity: z.number().optional(),
      unit: z.string().optional(),
      preparation: z.string().optional(),
      aisle: z.string().optional(),
      position: z.number(),
    }),
  ),
  steps: z.array(
    z.object({
      instruction: z.string(),
      position: z.number(),
    }),
  ),
});

export type ParsedRecipe = z.infer<typeof parsedRecipeSchema>;
export type ParsedIngredient = ParsedRecipe["ingredients"][number];
export type ParsedStep = ParsedRecipe["steps"][number];
