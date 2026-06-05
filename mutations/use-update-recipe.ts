import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { supabase } from "@/lib/supabase";

type UpdateRecipeDetailsInput = {
  id: string;
  title: string;
  source_name: string | null;
  description: string | null;
};

export function useUpdateRecipeDetails() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      title,
      source_name,
      description,
    }: UpdateRecipeDetailsInput) => {
      const { error } = await supabase
        .from("recipes")
        .update({ title, source_name, description })
        .eq("id", id);

      if (error) throw error;
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ["recipes"] });
      await queryClient.cancelQueries({ queryKey: ["recipes", input.id] });

      const previousDetail = queryClient.getQueryData(["recipes", input.id]);
      const previousList = queryClient.getQueryData(["recipes"]);

      queryClient.setQueryData(
        ["recipes", input.id],
        (old: Record<string, unknown> | undefined) =>
          old
            ? {
                ...old,
                title: input.title,
                source_name: input.source_name,
                description: input.description,
              }
            : old,
      );

      queryClient.setQueryData(
        ["recipes"],
        (old: Array<Record<string, unknown>> | undefined) =>
          old?.map((recipe) =>
            recipe.id === input.id
              ? {
                  ...recipe,
                  title: input.title,
                  source_name: input.source_name,
                }
              : recipe,
          ),
      );

      return { previousDetail, previousList };
    },
    onError: (_err, input, context) => {
      if (context?.previousDetail) {
        queryClient.setQueryData(["recipes", input.id], context.previousDetail);
      }
      if (context?.previousList) {
        queryClient.setQueryData(["recipes"], context.previousList);
      }
      Alert.alert(
        "Couldn't save",
        "Something went wrong updating this recipe. Please try again.",
      );
    },
    onSettled: (_data, _err, input) => {
      queryClient.invalidateQueries({ queryKey: ["recipes", input.id] });
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
  });
}
