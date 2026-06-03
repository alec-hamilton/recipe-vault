import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadRecipeImage } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import type { ParsedRecipe } from "@/schemas/parsed-recipe";

type SaveRecipeInput = {
  recipe: ParsedRecipe;
  imageBase64: string | undefined;
};

export function useSaveRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ recipe, imageBase64 }: SaveRecipeInput) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Not authenticated");

      const isLocalImage = recipe.image_url?.startsWith("file://");

      const { data: saved, error: recipeError } = await supabase
        .from("recipes")
        .insert({
          user_id: user.id,
          title: recipe.title,
          description: recipe.description,
          source_url: recipe.source_url,
          source_type: recipe.source_type,
          source_name: recipe.source_name,
          image_url: isLocalImage ? null : recipe.image_url,
          servings: recipe.servings,
          prep_time_minutes: recipe.prep_time_minutes,
          cook_time_minutes: recipe.cook_time_minutes,
        })
        .select("id")
        .single();

      if (recipeError) throw recipeError;

      const recipeId = saved.id;

      if (isLocalImage && imageBase64) {
        const storagePath = await uploadRecipeImage(
          imageBase64,
          user.id,
          recipeId,
        );

        const { error: updateError } = await supabase
          .from("recipes")
          .update({ image_url: storagePath })
          .eq("id", recipeId);

        if (updateError) throw updateError;
      }

      if (recipe.ingredients.length > 0) {
        const { data: savedIngredients, error: ingredientsError } =
          await supabase
            .from("ingredients")
            .insert(
              recipe.ingredients.map((ing) => ({
                recipe_id: recipeId,
                raw_text: ing.raw_text,
                display_text: ing.display_text,
                name: ing.name,
                quantity: ing.quantity,
                quantity_max: ing.quantity_max,
                unit: ing.unit,
                preparation: ing.preparation,
                size: ing.size,
                comment: ing.comment,
                purpose: ing.purpose,
                position: ing.position,
                group_name: ing.group_name,
                group_position: ing.group_position,
              })),
            )
            .select("id, position");

        if (ingredientsError) throw ingredientsError;

        const amountRows = savedIngredients.flatMap((saved) => {
          const original = recipe.ingredients.find(
            (ing) => ing.position === saved.position,
          );
          if (!original?.amounts?.length) return [];
          return original.amounts.map((amt, i) => ({
            ingredient_id: saved.id,
            position: i,
            quantity: amt.quantity,
            quantity_max: amt.quantity_max,
            unit: amt.unit,
            is_approximate: amt.is_approximate ?? false,
            is_range: amt.is_range ?? false,
          }));
        });

        if (amountRows.length > 0) {
          const { error: amountsError } = await supabase
            .from("ingredient_amounts")
            .insert(amountRows);
          if (amountsError) throw amountsError;
        }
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
