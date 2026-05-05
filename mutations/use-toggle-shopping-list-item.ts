import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { optimisticUpdate, rollback, invalidate } from "@/lib/shopping-list-cache";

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
    onMutate: ({ itemIds, isTicked }) => ({
      previous: optimisticUpdate(queryClient, (data) => {
        for (const slr of data.shopping_list_recipes) {
          for (const item of slr.shopping_list_items) {
            if (itemIds.includes(item.id)) {
              item.is_ticked = isTicked;
            }
          }
        }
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
