import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { EditDetailsSheet } from "@/components/edit-details-sheet";
import { useUpdateRecipeDetails } from "@/mutations/use-update-recipe";
import { useRecipe } from "@/queries/use-recipe";

export default function RecipeEditDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { mutate: updateDetails } = useUpdateRecipeDetails();
  const { data: recipe } = useRecipe(id);

  if (!recipe) return <Redirect href={`/recipe/${id}`} />;

  return (
    <EditDetailsSheet
      title={recipe.title}
      sourceName={recipe.source_name}
      description={recipe.description}
      onCancel={() => router.back()}
      onSave={(values) => {
        updateDetails({
          id,
          title: values.title,
          source_name: values.sourceName,
          description: values.description,
        });
        router.back();
      }}
    />
  );
}
