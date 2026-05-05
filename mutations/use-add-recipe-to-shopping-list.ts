import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { invalidate } from "@/lib/shopping-list-cache";

export function useAddRecipeToShoppingList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      recipeId,
      clearExisting,
    }: {
      recipeId: string;
      clearExisting: boolean;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Not authenticated");

      if (clearExisting) {
        await supabase
          .from("shopping_lists")
          .delete()
          .eq("user_id", user.id);
      }

      const { data: list, error: listError } = await supabase
        .from("shopping_lists")
        .upsert({ user_id: user.id }, { onConflict: "user_id" })
        .select("id")
        .single();

      if (listError) throw listError;

      const { data: listRecipe, error: linkError } = await supabase
        .from("shopping_list_recipes")
        .insert({ shopping_list_id: list.id, recipe_id: recipeId })
        .select("id")
        .single();

      if (linkError) throw linkError;

      const { data: ingredients, error: ingredientsError } = await supabase
        .from("ingredients")
        .select("id")
        .eq("recipe_id", recipeId);

      if (ingredientsError) throw ingredientsError;

      if (ingredients.length > 0) {
        const { error: itemsError } = await supabase
          .from("shopping_list_items")
          .insert(
            ingredients.map((ing) => ({
              shopping_list_id: list.id,
              shopping_list_recipe_id: listRecipe.id,
              ingredient_id: ing.id,
            })),
          );

        if (itemsError) throw itemsError;
      }

      return list.id;
    },
    onSuccess: () => {
      invalidate(queryClient);
    },
  });
}
