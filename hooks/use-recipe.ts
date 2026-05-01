import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export function useRecipe(id: string) {
  return useQuery({
    queryKey: ["recipes", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recipes")
        .select(`
          *,
          ingredients ( * ),
          steps ( * )
        `)
        .eq("id", id)
        .order("position", { referencedTable: "ingredients" })
        .order("position", { referencedTable: "steps" })
        .single();

      if (error) throw error;
      return data;
    },
  });
}
