import { StyledSafeAreaView } from "@/components/safe-area-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useRecipes } from "@/queries/use-recipes";
import { formatTime, totalTime } from "@/lib/format";
import { useRouter } from "expo-router";
import { FlatList, Image, Pressable, Text, View } from "react-native";

export default function RecipesScreen() {
  const router = useRouter();
  const { data: recipes = [] } = useRecipes();

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50">
      <View className="px-5 pb-2 pt-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-3xl font-bold text-zinc-900">Recipes</Text>
          <Pressable
            onPress={() => router.push("/add-recipe")}
            className="flex-row items-center gap-1"
          >
            <IconSymbol name="plus" size={16} color="#7c3aed" />
            <Text className="text-base font-semibold text-violet-600">Add</Text>
          </Pressable>
        </View>
        <Text className="mt-0.5 text-sm text-zinc-500">
          {recipes.length} saved
        </Text>
      </View>

      {recipes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-zinc-500">
            Your saved recipes will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-5 pb-4"
          ListHeaderComponent={
            <Text className="mb-2 mt-4 text-xs font-medium uppercase tracking-wide text-zinc-400">
              All recipes · A–Z
            </Text>
          }
          renderItem={({ item }) => {
            const totalMinutes = totalTime(
              item.prep_time_minutes,
              item.cook_time_minutes,
            );

            const subtitle = [
              item.source_name,
              totalMinutes ? formatTime(totalMinutes) : undefined,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <Pressable
                onPress={() => router.push(`/recipe/${item.id}`)}
                className="flex-row items-center py-3"
              >
                <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-zinc-200">
                  {item.image_url ? (
                    <Image
                      source={{ uri: item.image_url }}
                      className="h-full w-full"
                      resizeMode="cover"
                    />
                  ) : undefined}
                  {totalMinutes && (
                    <View className="absolute bottom-1 left-1 rounded bg-zinc-900/80 px-1 py-0.5">
                      <Text className="text-[10px] font-medium text-white">
                        {formatTime(totalMinutes)}
                      </Text>
                    </View>
                  )}
                </View>
                <View className="ml-3 flex-1">
                  <Text
                    className="text-base font-semibold text-zinc-900"
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  {subtitle ? (
                    <View className="mt-0.5 flex-row items-center">
                      <IconSymbol name="link" size={12} color="#a1a1aa" />
                      <Text
                        className="ml-1 text-sm text-zinc-500"
                        numberOfLines={1}
                      >
                        {subtitle}
                      </Text>
                    </View>
                  ) : undefined}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </StyledSafeAreaView>
  );
}
