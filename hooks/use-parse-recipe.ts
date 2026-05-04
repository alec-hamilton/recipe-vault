import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { parsedRecipeSchema } from "@/schemas/parsed-recipe";

export function useParseRecipe() {
  return useMutation({
    mutationFn: async (url: string) => {
      const { data, error } = await supabase.functions.invoke("parse-recipe", {
        body: { url },
      });

      if (error) {
        throw new Error(
          data?.error ??
            "Failed to parse recipe. Please check the URL and try again.",
        );
      }

      return parsedRecipeSchema.parse(data);
    },
  });
}
