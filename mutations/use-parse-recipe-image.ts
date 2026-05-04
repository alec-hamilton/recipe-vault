import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { parsedRecipeSchema } from "@/schemas/parsed-recipe";

export function useParseRecipeImage() {
  return useMutation({
    mutationFn: async (images: string[]) => {
      const { data, error } = await supabase.functions.invoke(
        "parse-recipe-image",
        { body: { images } },
      );

      if (error) {
        throw new Error(
          data?.error ??
            "Failed to parse recipe from image. Please try again.",
        );
      }

      return parsedRecipeSchema.parse(data);
    },
  });
}
