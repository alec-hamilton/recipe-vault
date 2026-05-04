import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { ParsedRecipe } from "@/schemas/parsed-recipe";

export function useSaveRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (recipe: ParsedRecipe) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Not authenticated");

      const { data: saved, error: recipeError } = await supabase
        .from("recipes")
        .insert({
          user_id: user.id,
          title: recipe.title,
          description: recipe.description,
          source_url: recipe.source_url,
          source_type: recipe.source_type,
          source_name: recipe.source_name,
          image_url: recipe.image_url,
          servings: recipe.servings,
          prep_time_minutes: recipe.prep_time_minutes,
          cook_time_minutes: recipe.cook_time_minutes,
        })
        .select("id")
        .single();

      if (recipeError) throw recipeError;

      const recipeId = saved.id;

      if (recipe.ingredients.length > 0) {
        const { error: ingredientsError } = await supabase
          .from("ingredients")
          .insert(
            recipe.ingredients.map((ing) => ({
              recipe_id: recipeId,
              raw_text: ing.raw_text,
              name: ing.name,
              quantity: ing.quantity,
              unit: ing.unit,
              preparation: ing.preparation,
              aisle: ing.aisle ?? "Other",
              position: ing.position,
            })),
          );

        if (ingredientsError) throw ingredientsError;
      }

      if (recipe.steps.length > 0) {
        const { error: stepsError } = await supabase.from("steps").insert(
          recipe.steps.map((step) => ({
            recipe_id: recipeId,
            instruction: step.instruction,
            position: step.position,
          })),
        );

        if (stepsError) throw stepsError;
      }

      return recipeId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
  });
}
