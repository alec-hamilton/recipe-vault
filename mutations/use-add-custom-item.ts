import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import {
  optimisticUpdate,
  rollback,
  invalidate,
} from "@/lib/shopping-list-cache";

async function lookupAisle(name: string): Promise<string> {
  const { data } = await supabase
    .from("ingredients")
    .select("aisle")
    .ilike("name", name.trim())
    .limit(100);

  if (!data || data.length === 0) return "Other";

  const counts = new Map<string, number>();
  for (const row of data) {
    counts.set(row.aisle, (counts.get(row.aisle) ?? 0) + 1);
  }

  let bestAisle = "Other";
  let bestCount = 0;
  for (const [aisle, count] of counts) {
    if (count > bestCount) {
      bestAisle = aisle;
      bestCount = count;
    }
  }

  return bestAisle;
}

export function useAddCustomItem() {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: ({ name }) => ({
      previous: optimisticUpdate(queryClient, (data) => {
        data.shopping_list_custom_items.push({
          id: `temp-${Date.now()}`,
          shopping_list_id: data.id,
          name: name.trim(),
          aisle: "Other",
          is_ticked: false,
          added_at: new Date().toISOString(),
        });
        return data;
      }),
    }),
    onError: (_err, _vars, context) => {
      rollback(queryClient, context?.previous);
    },
    onSettled: () => {
      invalidate(queryClient);
    },
    mutationFn: async ({ name }: { name: string }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Not authenticated");

      const { data: list, error: listError } = await supabase
        .from("shopping_lists")
        .upsert({ user_id: user.id }, { onConflict: "user_id" })
        .select("id")
        .single();

      if (listError) throw listError;

      const aisle = await lookupAisle(name);

      const { error } = await supabase
        .from("shopping_list_custom_items")
        .insert({ shopping_list_id: list.id, name: name.trim(), aisle });

      if (error) throw error;
    },
  });
}
