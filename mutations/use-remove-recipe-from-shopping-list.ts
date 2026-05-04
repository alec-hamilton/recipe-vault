import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { ShoppingListData } from "@/queries/use-shopping-list";

export function useRemoveRecipeFromShoppingList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      shoppingListRecipeId,
    }: {
      shoppingListRecipeId: string;
    }) => {
      const { error } = await supabase
        .from("shopping_list_recipes")
        .delete()
        .eq("id", shoppingListRecipeId);

      if (error) throw error;
    },
    onMutate: async ({ shoppingListRecipeId }) => {
      await queryClient.cancelQueries({ queryKey: ["shopping-list"] });

      const previous =
        queryClient.getQueryData<ShoppingListData>(["shopping-list"]);

      if (previous) {
        const updated = structuredClone(previous);
        updated.shopping_list_recipes = updated.shopping_list_recipes.filter(
          (r) => r.id !== shoppingListRecipeId,
        );
        queryClient.setQueryData(["shopping-list"], updated);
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
