import { Redirect, useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { RecipeContent } from "@/components/recipe-content";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { useParsedRecipe } from "@/contexts/parsed-recipe";
import { useSaveRecipe } from "@/mutations/use-save-recipe";

export default function ReviewScreen() {
  const router = useRouter();
  const { recipe, imageBase64 } = useParsedRecipe();
  const {
    mutate: save,
    isPending: isSaving,
    error: saveError,
  } = useSaveRecipe();

  if (!recipe) return <Redirect href="/add-recipe" />;

  function handleSave() {
    if (!recipe) return;
    save(
      { recipe, imageBase64 },
      {
        onSuccess: () => {
          router.dismissAll();
        },
      },
    );
  }

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50">
      <View className="flex-row items-center justify-between px-5 pt-2">
        <Pressable onPress={() => router.back()}>
          <Text className="text-base text-violet-600">Back</Text>
        </Pressable>
        <Pressable onPress={handleSave} disabled={isSaving}>
          <Text className="text-base font-semibold text-violet-600">
            {isSaving ? "Saving..." : "Save"}
          </Text>
        </Pressable>
      </View>

      {saveError ? (
        <Text className="px-5 pt-2 text-sm text-red-600">
          {saveError.message}
        </Text>
      ) : null}

      <RecipeContent
        title={recipe.title}
        description={recipe.description}
        image_url={recipe.image_url}
        source_name={recipe.source_name}
        servings={recipe.servings}
        prep_time_minutes={recipe.prep_time_minutes}
        cook_time_minutes={recipe.cook_time_minutes}
        ingredients={recipe.ingredients}
        steps={recipe.steps}
        isEditing
        onEditDetails={() => router.push("/add-recipe/edit-details")}
      />
    </StyledSafeAreaView>
  );
}
