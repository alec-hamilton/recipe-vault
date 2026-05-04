import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { RecipeContent } from "@/components/recipe-content";
import { useRecipe } from "@/hooks/use-recipe";

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: recipe, isLoading } = useRecipe(id);

  if (isLoading || !recipe) {
    return (
      <View className="flex-1 items-center justify-center bg-stone-50">
        <ActivityIndicator />
      </View>
    );
  }

  const Container = recipe.image_url ? View : StyledSafeAreaView;

  return (
    <Container className="flex-1 bg-stone-50">
      {!recipe.image_url ? (
        <View className="px-4 pt-2">
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-zinc-100"
          >
            <IconSymbol name="chevron.left" size={20} color="#18181b" />
          </Pressable>
        </View>
      ) : undefined}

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
      >
        <View className="absolute bottom-0 left-0 right-0 px-5 pb-8 pt-3">
          <View className="flex-row items-center justify-between rounded-2xl bg-zinc-900 px-5 py-4">
            <View>
              <Text className="text-base font-semibold text-white">
                Cook this
              </Text>
              <Text className="text-xs uppercase tracking-wide text-zinc-400">
                Add {recipe.ingredients.length} items to shopping
              </Text>
            </View>
            <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
              <IconSymbol name="chevron.right" size={18} color="#18181b" />
            </View>
          </View>
        </View>
      </RecipeContent>

      {recipe.image_url ? (
        <View className="absolute left-4 top-14">
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/90"
          >
            <IconSymbol name="chevron.left" size={20} color="#18181b" />
          </Pressable>
        </View>
      ) : undefined}
    </Container>
  );
}
