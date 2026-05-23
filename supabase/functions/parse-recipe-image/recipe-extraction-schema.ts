import { z } from "zod";
import { AISLES } from "../../../schemas/aisles.ts";

export const recipeExtractionSchema = z.object({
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
      aisle: z.enum(AISLES),
    }),
  ),
  steps: z.array(
    z.object({
      instruction: z.string(),
    }),
  ),
});
