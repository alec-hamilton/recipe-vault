import { useShoppingList } from "@/queries/use-shopping-list";

export function useRecipeOnShoppingList(recipeId: string) {
  const { data: list } = useShoppingList();

  return (
    list?.shopping_list_recipes.some((r) => r.recipe_id === recipeId) ?? false
  );
}
