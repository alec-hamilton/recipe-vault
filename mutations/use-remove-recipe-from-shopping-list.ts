import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import {
  optimisticUpdate,
  rollback,
  invalidate,
} from "@/lib/shopping-list-cache";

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
    onMutate: ({ shoppingListRecipeId }) => ({
      previous: optimisticUpdate(queryClient, (data) => ({
        ...data,
        shopping_list_recipes: data.shopping_list_recipes.filter(
          (r) => r.id !== shoppingListRecipeId,
        ),
      })),
    }),
    onError: (_err, _vars, context) => {
      rollback(queryClient, context?.previous);
    },
    onSettled: () => {
      invalidate(queryClient);
    },
  });
}
