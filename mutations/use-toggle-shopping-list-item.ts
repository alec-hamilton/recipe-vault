import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  invalidate,
  optimisticUpdate,
  rollback,
} from "@/lib/shopping-list-cache";
import { supabase } from "@/lib/supabase";
import type { ShoppingListData } from "@/queries/use-shopping-list";

function applyRecipeToggle(
  data: ShoppingListData,
  itemIds: string[],
  isTicked: boolean,
): ShoppingListData {
  for (const recipe of data.shopping_list_recipes) {
    for (const item of recipe.shopping_list_items) {
      if (itemIds.includes(item.id)) {
        item.is_ticked = isTicked;
      }
    }
  }
  return data;
}

function applyCustomToggle(
  data: ShoppingListData,
  itemIds: string[],
  isTicked: boolean,
): ShoppingListData {
  for (const item of data.shopping_list_custom_items) {
    if (itemIds.includes(item.id)) {
      item.is_ticked = isTicked;
    }
  }
  return data;
}

const TABLE_BY_SOURCE = {
  recipe: "shopping_list_items",
  custom: "shopping_list_custom_items",
} as const;

const TOGGLE_BY_SOURCE = {
  recipe: applyRecipeToggle,
  custom: applyCustomToggle,
} as const;

export function useToggleShoppingListItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemIds,
      isTicked,
      source,
    }: {
      itemIds: string[];
      isTicked: boolean;
      source: "recipe" | "custom";
    }) => {
      const { error } = await supabase
        .from(TABLE_BY_SOURCE[source])
        .update({ is_ticked: isTicked })
        .in("id", itemIds);

      if (error) throw error;
    },
    onMutate: ({ itemIds, isTicked, source }) => ({
      previous: optimisticUpdate(queryClient, (data) =>
        TOGGLE_BY_SOURCE[source](data, itemIds, isTicked),
      ),
    }),
    onError: (_err, _vars, context) => {
      rollback(queryClient, context?.previous);
    },
    onSettled: () => {
      invalidate(queryClient);
    },
  });
}
