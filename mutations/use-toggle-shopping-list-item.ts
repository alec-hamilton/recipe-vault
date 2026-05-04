import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { ShoppingListData } from "@/queries/use-shopping-list";

export function useToggleShoppingListItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemIds,
      isTicked,
    }: {
      itemIds: string[];
      isTicked: boolean;
    }) => {
      const { error } = await supabase
        .from("shopping_list_items")
        .update({ is_ticked: isTicked })
        .in("id", itemIds);

      if (error) throw error;
    },
    onMutate: async ({ itemIds, isTicked }) => {
      await queryClient.cancelQueries({ queryKey: ["shopping-list"] });

      const previous =
        queryClient.getQueryData<ShoppingListData>(["shopping-list"]);

      if (previous) {
        const updated = structuredClone(previous);
        for (const slr of updated.shopping_list_recipes) {
          for (const item of slr.shopping_list_items) {
            if (itemIds.includes(item.id)) {
              item.is_ticked = isTicked;
            }
          }
        }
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
