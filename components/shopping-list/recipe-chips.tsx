import { Pressable, ScrollView, Text, View } from "react-native";
import { IconSymbol } from "@/components/ui/icon-symbol";

type Recipe = {
  id: string;
  shoppingListRecipeId: string;
  title: string;
};

export function RecipeChips({
  recipes,
  onRemove,
}: {
  recipes: Recipe[];
  onRemove: (shoppingListRecipeId: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="px-5 gap-x-2"
      className="mb-5 grow-0 min-h-10"
    >
      {recipes.map((recipe) => {
        return (
          <View
            key={recipe.shoppingListRecipeId}
            className="flex-row items-center gap-x-2 rounded-full bg-zinc-100 py-2 pl-3 pr-2"
          >
            <Text
              className="text-sm font-medium text-zinc-900"
              numberOfLines={1}
            >
              {recipe.title}
            </Text>
            <Pressable
              onPress={() => onRemove(recipe.shoppingListRecipeId)}
              hitSlop={8}
            >
              <IconSymbol name="xmark" size={14} color="#71717a" />
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}
