import { Redirect, useRouter } from "expo-router";
import { EditDetailsSheet } from "@/components/edit-details-sheet";
import { useParsedRecipe } from "@/contexts/parsed-recipe";

export default function AddRecipeEditDetailsScreen() {
  const router = useRouter();
  const { recipe, setRecipe } = useParsedRecipe();

  if (!recipe) return <Redirect href="/add-recipe" />;

  return (
    <EditDetailsSheet
      title={recipe.title}
      sourceName={recipe.source_name ?? null}
      description={recipe.description ?? null}
      onCancel={() => router.back()}
      onSave={(values) => {
        setRecipe({
          ...recipe,
          title: values.title,
          source_name: values.sourceName,
          description: values.description,
        });
        router.back();
      }}
    />
  );
}
