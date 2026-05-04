import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { ShoppingListData } from "@/queries/use-shopping-list";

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
    onMutate: async ({ mode }) => {
      await queryClient.cancelQueries({ queryKey: ["shopping-list"] });

      const previous =
        queryClient.getQueryData<ShoppingListData>(["shopping-list"]);

      if (previous) {
        if (mode === "all") {
          queryClient.setQueryData(["shopping-list"], null);
        } else {
          const updated = structuredClone(previous);
          for (const recipe of updated.shopping_list_recipes) {
            recipe.shopping_list_items = recipe.shopping_list_items.filter(
              (item) => !item.is_ticked,
            );
          }
          updated.shopping_list_recipes = updated.shopping_list_recipes.filter(
            (r) => r.shopping_list_items.length > 0,
          );
          queryClient.setQueryData(["shopping-list"], updated);
        }
      }

      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["shopping-list"], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["shopping-list"] });
    },
  });
}
