import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { EditPill } from "@/components/edit-pill";
import { RecipeContent } from "@/components/recipe-content";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useRecipeOnShoppingList } from "@/hooks/use-recipe-on-shopping-list";
import { useShoppingListMutations } from "@/hooks/use-shopping-list-mutations";
import { useRecipe } from "@/queries/use-recipe";
import { useShoppingList } from "@/queries/use-shopping-list";

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const { data: recipe, isLoading } = useRecipe(id);
  const { data: shoppingList } = useShoppingList();
  const isOnShoppingList = useRecipeOnShoppingList(id);
  const { addRecipe: addToShoppingList } = useShoppingListMutations();

  function handleAddToShoppingList() {
    if (!recipe) return;

    if (isOnShoppingList) {
      router.push("/(tabs)/shopping-list");
      return;
    }

    const allItems =
      shoppingList?.shopping_list_recipes.flatMap(
        (listRecipe) => listRecipe.shopping_list_items,
      ) ?? [];
    const hasItems = allItems.length > 0;
    const allTicked = hasItems && allItems.every((item) => item.is_ticked);
    const hasUnticked = hasItems && allItems.some((item) => !item.is_ticked);

    function addRecipe(clearExisting: boolean) {
      addToShoppingList(id, clearExisting, () => {
        Alert.alert("Added!", `${recipe?.title} added to your shopping list.`, [
          { text: "OK" },
          {
            text: "View",
            onPress: () => router.push("/(tabs)/shopping-list"),
          },
        ]);
      });
    }

    if (!hasItems) {
      addRecipe(false);
      return;
    }

    if (allTicked) {
      Alert.alert(
        "Start fresh?",
        "Your current shopping list is complete. Clear it and start a new one?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Clear & add", onPress: () => addRecipe(true) },
        ],
      );
      return;
    }

    if (hasUnticked) {
      Alert.alert(
        "Add to list",
        "You still have items to buy on your shopping list.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Add to current list", onPress: () => addRecipe(false) },
          {
            text: "Clear & start fresh",
            style: "destructive",
            onPress: () => addRecipe(true),
          },
        ],
      );
    }
  }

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
        <View className="flex-row items-center justify-between px-4 pt-2">
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-zinc-100"
          >
            <IconSymbol name="chevron.left" size={20} color="#18181b" />
          </Pressable>
          <EditPill
            isEditing={isEditing}
            onPress={() => setIsEditing((v) => !v)}
          />
        </View>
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
        isEditing={isEditing}
        onEditDetails={() =>
          router.push({ pathname: "/recipe/edit-details", params: { id } })
        }
      >
        <View className="absolute bottom-0 left-0 right-0 px-5 pb-8 pt-3">
          <Pressable
            onPress={handleAddToShoppingList}
            className={`flex-row items-center justify-between rounded-2xl px-5 py-4 ${
              isOnShoppingList ? "bg-zinc-200" : "bg-zinc-900"
            }`}
          >
            <View>
              <Text
                className={`text-base font-semibold ${
                  isOnShoppingList ? "text-zinc-700" : "text-white"
                }`}
              >
                {isOnShoppingList ? "On shopping list" : "Cook this"}
              </Text>
              <Text
                className={`text-xs uppercase tracking-wide ${
                  isOnShoppingList ? "text-zinc-500" : "text-zinc-400"
                }`}
              >
                {isOnShoppingList
                  ? `${recipe.ingredients.length} items added`
                  : `Add ${recipe.ingredients.length} items to shopping`}
              </Text>
            </View>
            <View
              className={`h-10 w-10 items-center justify-center rounded-full ${
                isOnShoppingList ? "bg-zinc-400" : "bg-white"
              }`}
            >
              <IconSymbol
                name={isOnShoppingList ? "checkmark" : "chevron.right"}
                size={18}
                color={isOnShoppingList ? "#ffffff" : "#18181b"}
              />
            </View>
          </Pressable>
        </View>
      </RecipeContent>

      {recipe.image_url ? (
        <>
          <View className="absolute left-4 top-14">
            <Pressable
              onPress={() => router.back()}
              className="h-10 w-10 items-center justify-center rounded-full bg-white/90"
            >
              <IconSymbol name="chevron.left" size={20} color="#18181b" />
            </Pressable>
          </View>
          <View className="absolute right-4 top-14">
            <EditPill
              isEditing={isEditing}
              onPress={() => setIsEditing((v) => !v)}
            />
          </View>
        </>
      ) : null}
    </Container>
  );
}
