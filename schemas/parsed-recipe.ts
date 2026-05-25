import { z } from "zod";

const ingredientAmountSchema = z.object({
  quantity: z.number(),
  quantity_max: z.number().nullish(),
  unit: z.string().nullish(),
  is_approximate: z.boolean().nullish().default(false),
  is_range: z.boolean().nullish().default(false),
});

export const parsedRecipeSchema = z.object({
  title: z.string(),
  description: z.string().nullish(),
  image_url: z.string().nullish(),
  source_url: z.string().nullish(),
  source_type: z.enum(["url", "photo", "manual"]),
  source_name: z.string().nullish(),
  servings: z.number().nullish(),
  prep_time_minutes: z.number().nullish(),
  cook_time_minutes: z.number().nullish(),
  ingredients: z.array(
    z.object({
      raw_text: z.string(),
      display_text: z.string().nullish(),
      name: z.string().nullish(),
      quantity: z.number().nullish(),
      quantity_max: z.number().nullish(),
      unit: z.string().nullish(),
      preparation: z.string().nullish(),
      size: z.string().nullish(),
      comment: z.string().nullish(),
      purpose: z.string().nullish(),
      amounts: z.array(ingredientAmountSchema).nullish().default([]),
      aisle: z.string().nullish(),
      position: z.number(),
      group_name: z.string().nullish(),
      group_position: z.number().nullish(),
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
export type IngredientAmount = z.infer<typeof ingredientAmountSchema>;
