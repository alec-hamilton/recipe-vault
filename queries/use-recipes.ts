import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export function useRecipes() {
  return useQuery({
    queryKey: ["recipes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recipes")
        .select(
          "id, title, source_name, image_url, servings, prep_time_minutes, cook_time_minutes",
        )
        .order("title");

      if (error) throw error;
      return data;
    },
  });
}

export type Recipe = NonNullable<ReturnType<typeof useRecipes>["data"]>[number];
