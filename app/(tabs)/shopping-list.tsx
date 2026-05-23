import { useMemo, useState } from "react";
import { Alert, SectionList, Text, TextInput, View } from "react-native";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { AisleSectionHeader } from "@/components/shopping-list/aisle-section";
import { EmptyState } from "@/components/shopping-list/empty-state";
import { ItemRow } from "@/components/shopping-list/item-row";
import { ListMenu } from "@/components/shopping-list/list-menu";
import { ProgressBar } from "@/components/shopping-list/progress-bar";
import { RecipeChips } from "@/components/shopping-list/recipe-chips";
import {
  buildShoppingItems,
  type ShoppingItem,
  totalProgress,
} from "@/lib/shopping-list";
import { useAddCustomItem } from "@/mutations/use-add-custom-item";
import { useClearShoppingList } from "@/mutations/use-clear-shopping-list";
import { useRemoveRecipeFromShoppingList } from "@/mutations/use-remove-recipe-from-shopping-list";
import { useToggleShoppingListItem } from "@/mutations/use-toggle-shopping-list-item";
import { useShoppingList } from "@/queries/use-shopping-list";
import { AISLES } from "@/schemas/aisles";

export default function ShoppingListScreen() {
  const { data: shoppingList } = useShoppingList();
  const removeRecipe = useRemoveRecipeFromShoppingList();
  const toggleItem = useToggleShoppingListItem();
  const clearList = useClearShoppingList();
  const addCustomItem = useAddCustomItem();
  const [customItemName, setCustomItemName] = useState("");

  const grouped = useMemo(() => {
    if (!shoppingList) return new Map<string, ShoppingItem[]>();
    return buildShoppingItems(shoppingList);
  }, [shoppingList]);

  const { ticked, total } = useMemo(() => totalProgress(grouped), [grouped]);

  const isEmpty = total === 0;

  const sections = useMemo(() => {
    return AISLES.filter((aisle) => grouped.has(aisle)).map((aisle) => ({
      title: aisle,
      data: grouped.get(aisle) ?? [],
    }));
  }, [grouped]);

  const recipes = useMemo(() => {
    if (!shoppingList) return [];
    return shoppingList.shopping_list_recipes.map((listRecipe) => ({
      id: listRecipe.recipe_id,
      shoppingListRecipeId: listRecipe.id,
      title: listRecipe.recipe.title,
    }));
  }, [shoppingList]);

  function handleRemoveRecipe(shoppingListRecipeId: string) {
    if (!shoppingList) return;

    const listRecipe = shoppingList.shopping_list_recipes.find(
      (recipe) => recipe.id === shoppingListRecipeId,
    );
    if (!listRecipe) return;

    const tickedItems = listRecipe.shopping_list_items.filter(
      (item) => item.is_ticked,
    );

    if (tickedItems.length > 0) {
      Alert.alert(
        "Remove recipe?",
        `${tickedItems.length} item${tickedItems.length === 1 ? "" : "s"} from this recipe ${tickedItems.length === 1 ? "has" : "have"} already been ticked off. Remove anyway?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: () => removeRecipe.mutate({ shoppingListRecipeId }),
          },
        ],
      );
    } else {
      removeRecipe.mutate({ shoppingListRecipeId });
    }
  }

  function handleToggle(
    itemId: string,
    isTicked: boolean,
    source: "recipe" | "custom",
  ) {
    toggleItem.mutate({ itemId, isTicked, source });
  }

  function handleAddCustomItem() {
    const trimmed = customItemName.trim();
    if (!trimmed) return;
    setCustomItemName("");
    addCustomItem.mutate({ name: trimmed });
  }

  function handleClearTicked() {
    if (!shoppingList) return;
    clearList.mutate({ shoppingListId: shoppingList.id, mode: "ticked" });
  }

  function handleClearAll() {
    if (!shoppingList) return;
    Alert.alert(
      "Clear all?",
      "This will remove all recipes and items from your shopping list.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear all",
          style: "destructive",
          onPress: () =>
            clearList.mutate({ shoppingListId: shoppingList.id, mode: "all" }),
        },
      ],
    );
  }

  const addItemInput = (
    <View className="mx-5 mb-4">
      <TextInput
        className="h-12 rounded-lg border border-zinc-200 bg-white px-4 text-base text-zinc-900"
        placeholder="Add an item..."
        placeholderTextColor="#a1a1aa"
        value={customItemName}
        onChangeText={setCustomItemName}
        onSubmitEditing={handleAddCustomItem}
        returnKeyType="done"
      />
    </View>
  );

  if (isEmpty) {
    return (
      <StyledSafeAreaView className="flex-1 bg-stone-50" edges={["top"]}>
        <View className="px-5 pb-2 pt-2">
          <Text className="text-3xl font-bold text-zinc-900">Shopping</Text>
        </View>
        {addItemInput}
        <EmptyState />
      </StyledSafeAreaView>
    );
  }

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50" edges={["top"]}>
      <View className="px-5 pb-2 pt-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-3xl font-bold text-zinc-900">Shopping</Text>
          <ListMenu
            onClearTicked={handleClearTicked}
            onClearAll={handleClearAll}
          />
        </View>
        <Text className="mt-0.5 text-sm text-zinc-500">
          {total - ticked} to buy{ticked > 0 ? ` · ${ticked} ticked off` : ""}
        </Text>
      </View>

      {recipes.length > 0 && (
        <RecipeChips recipes={recipes} onRemove={handleRemoveRecipe} />
      )}
      <ProgressBar ticked={ticked} total={total} />

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.itemId}
        renderSectionHeader={({ section }) => (
          <AisleSectionHeader aisle={section.title} items={section.data} />
        )}
        renderItem={({ item }) => (
          <ItemRow item={item} onToggle={handleToggle} />
        )}
        ListHeaderComponent={addItemInput}
        contentContainerClassName="pb-8"
        stickySectionHeadersEnabled
      />
    </StyledSafeAreaView>
  );
}
