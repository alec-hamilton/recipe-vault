import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export const shoppingListKey = ["shopping-list"];

export function useShoppingList() {
  return useQuery({
    queryKey: shoppingListKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shopping_lists")
        .select(
          `
          *,
          shopping_list_recipes (
            *,
            recipe:recipes ( id, title, image_url, prep_time_minutes, cook_time_minutes ),
            shopping_list_items (
              *,
              ingredient:ingredients ( id, name, quantity, quantity_max, unit, aisle:aisles(name), raw_text )
            )
          ),
          shopping_list_custom_items ( id, shopping_list_id, name, is_ticked, added_at, aisle:aisles(name) )
        `,
        )
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

export type ShoppingListData = NonNullable<
  Awaited<ReturnType<ReturnType<typeof useShoppingList>["refetch"]>>["data"]
>;
