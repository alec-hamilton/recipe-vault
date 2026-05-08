import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import {
  optimisticUpdate,
  rollback,
  invalidate,
} from "@/lib/shopping-list-cache";

export function useClearShoppingList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      shoppingListId,
      mode,
    }: {
      shoppingListId: string;
      mode: "ticked" | "all";
    }) => {
      if (mode === "all") {
        const { error } = await supabase
          .from("shopping_lists")
          .delete()
          .eq("id", shoppingListId);

        if (error) throw error;
        return;
      }

      const { error: deleteError } = await supabase
        .from("shopping_list_items")
        .delete()
        .eq("shopping_list_id", shoppingListId)
        .eq("is_ticked", true);

      if (deleteError) throw deleteError;

      const { error: customDeleteError } = await supabase
        .from("shopping_list_custom_items")
        .delete()
        .eq("shopping_list_id", shoppingListId)
        .eq("is_ticked", true);

      if (customDeleteError) throw customDeleteError;

      const { data: orphaned, error: orphanError } = await supabase
        .from("shopping_list_recipes")
        .select("id, shopping_list_items ( id )")
        .eq("shopping_list_id", shoppingListId);

      if (orphanError) throw orphanError;

      const emptyRecipeIds = orphaned
        .filter((r) => r.shopping_list_items.length === 0)
        .map((r) => r.id);

      if (emptyRecipeIds.length > 0) {
        const { error: cleanupError } = await supabase
          .from("shopping_list_recipes")
          .delete()
          .in("id", emptyRecipeIds);

        if (cleanupError) throw cleanupError;
      }
    },
    onMutate: ({ mode }) => ({
      previous: optimisticUpdate(queryClient, (data) => {
        if (mode === "all") return null;

        for (const recipe of data.shopping_list_recipes) {
          recipe.shopping_list_items = recipe.shopping_list_items.filter(
            (item) => !item.is_ticked,
          );
        }
        data.shopping_list_recipes = data.shopping_list_recipes.filter(
          (r) => r.shopping_list_items.length > 0,
        );
        data.shopping_list_custom_items =
          data.shopping_list_custom_items.filter((item) => !item.is_ticked);
        return data;
      }),
    }),
    onError: (_err, _vars, context) => {
      rollback(queryClient, context?.previous);
    },
    onSettled: () => {
      invalidate(queryClient);
    },
  });
}
