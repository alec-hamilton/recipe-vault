import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { parsedRecipeSchema } from "@/schemas/parsed-recipe";

const PARSER_URL =
  process.env.EXPO_PUBLIC_RECIPE_PARSER_URL ?? "http://localhost:8000";

export function useParseRecipe() {
  return useMutation({
    mutationFn: async ({ url, html }: { url: string; html: string }) => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("You must be signed in to parse recipes.");
      }

      const response = await fetch(`${PARSER_URL}/parse`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ url, html }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(
          body?.detail ??
            "Failed to parse recipe. Please check the URL and try again.",
        );
      }

      const data = await response.json();
      return parsedRecipeSchema.parse(data);
    },
  });
}
