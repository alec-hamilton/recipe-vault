import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export function useAisles() {
  return useQuery({
    queryKey: ["aisles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("aisles")
        .select("id, name")
        .order("sort_order");

      if (error) throw error;
      return data;
    },
    staleTime: 1000 * 60 * 60 * 24 * 7,
  });
}
