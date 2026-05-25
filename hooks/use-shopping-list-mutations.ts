import type { QueryClient } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import {
  shoppingListKey as SHOPPING_LIST_KEY,
  type ShoppingListData,
} from "@/queries/use-shopping-list";

// --- Cache helpers ---

async function optimisticUpdate(
  queryClient: QueryClient,
  updater: (data: ShoppingListData) => ShoppingListData | null,
): Promise<ShoppingListData | undefined> {
  await queryClient.cancelQueries({ queryKey: SHOPPING_LIST_KEY });

  const previous =
    queryClient.getQueryData<ShoppingListData>(SHOPPING_LIST_KEY);

  if (previous) {
    queryClient.setQueryData(
      SHOPPING_LIST_KEY,
      updater(structuredClone(previous)),
    );
  }

  return previous;
}

function rollback(
  queryClient: QueryClient,
  previous: ShoppingListData | undefined,
): void {
  if (previous) {
    queryClient.setQueryData(SHOPPING_LIST_KEY, previous);
  }
}

function invalidate(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: SHOPPING_LIST_KEY });
}

// --- Optimistic updaters (pure) ---

const TABLE_BY_SOURCE = {
  recipe: "shopping_list_items",
  custom: "shopping_list_custom_items",
} as const;

function applyToggle(
  data: ShoppingListData,
  itemId: string,
  isTicked: boolean,
  source: "recipe" | "custom",
): ShoppingListData {
  if (source === "recipe") {
    for (const recipe of data.shopping_list_recipes) {
      for (const item of recipe.shopping_list_items) {
        if (item.id === itemId) {
          item.is_ticked = isTicked;
        }
      }
    }
  } else {
    for (const item of data.shopping_list_custom_items) {
      if (item.id === itemId) {
        item.is_ticked = isTicked;
      }
    }
  }
  return data;
}

function applyClear(
  data: ShoppingListData,
  mode: "ticked" | "all",
): ShoppingListData | null {
  if (mode === "all") return null;

  for (const recipe of data.shopping_list_recipes) {
    recipe.shopping_list_items = recipe.shopping_list_items.filter(
      (item) => !item.is_ticked,
    );
  }
  data.shopping_list_recipes = data.shopping_list_recipes.filter(
    (r) => r.shopping_list_items.length > 0,
  );
  data.shopping_list_custom_items = data.shopping_list_custom_items.filter(
    (item) => !item.is_ticked,
  );
  return data;
}

function applyRemoveRecipe(
  data: ShoppingListData,
  shoppingListRecipeId: string,
): ShoppingListData {
  return {
    ...data,
    shopping_list_recipes: data.shopping_list_recipes.filter(
      (r) => r.id !== shoppingListRecipeId,
    ),
  };
}

function applyAddCustomItem(
  data: ShoppingListData,
  name: string,
): ShoppingListData {
  data.shopping_list_custom_items.push({
    id: `temp-${Date.now()}`,
    shopping_list_id: data.id,
    name: name.trim(),
    aisle: "Other",
    is_ticked: false,
    added_at: new Date().toISOString(),
  });
  return data;
}

// --- Aisle lookup ---

async function lookupAisle(name: string): Promise<string> {
  const { data } = await supabase
    .from("ingredients")
    .select("aisle")
    .ilike("name", name.trim())
    .limit(100);

  if (!data || data.length === 0) return "Other";

  const counts = new Map<string, number>();
  for (const row of data) {
    counts.set(row.aisle, (counts.get(row.aisle) ?? 0) + 1);
  }

  let bestAisle = "Other";
  let bestCount = 0;
  for (const [aisle, count] of counts) {
    if (count > bestCount) {
      bestAisle = aisle;
      bestCount = count;
    }
  }

  return bestAisle;
}

// --- The hook ---

export function useShoppingListMutations() {
  const queryClient = useQueryClient();

  const toggleMutation = useMutation({
    mutationFn: async ({
      itemId,
      isTicked,
      source,
    }: {
      itemId: string;
      isTicked: boolean;
      source: "recipe" | "custom";
    }) => {
      const { error } = await supabase
        .from(TABLE_BY_SOURCE[source])
        .update({ is_ticked: isTicked })
        .eq("id", itemId);

      if (error) throw error;
    },
    onMutate: async ({ itemId, isTicked, source }) => ({
      previous: await optimisticUpdate(queryClient, (data) =>
        applyToggle(data, itemId, isTicked, source),
      ),
    }),
    onError: (_err, _vars, context) => {
      rollback(queryClient, context?.previous);
    },
    onSettled: () => {
      invalidate(queryClient);
    },
  });

  const clearMutation = useMutation({
    mutationFn: async ({
      mode,
      shoppingListId,
    }: {
      mode: "ticked" | "all";
      shoppingListId: string;
    }) => {
      if (mode === "all") {
        const { error } = await supabase
          .from("shopping_lists")
          .delete()
          .eq("id", shoppingListId);

        if (error) throw error;
        return;
      }

      const { error: deleteError } = await supabase
        .from("shopping_list_items")
        .delete()
        .eq("shopping_list_id", shoppingListId)
        .eq("is_ticked", true);

      if (deleteError) throw deleteError;

      const { error: customDeleteError } = await supabase
        .from("shopping_list_custom_items")
        .delete()
        .eq("shopping_list_id", shoppingListId)
        .eq("is_ticked", true);

      if (customDeleteError) throw customDeleteError;

      const { data: orphaned, error: orphanError } = await supabase
        .from("shopping_list_recipes")
        .select("id, shopping_list_items ( id )")
        .eq("shopping_list_id", shoppingListId);

      if (orphanError) throw orphanError;

      const emptyRecipeIds = orphaned
        .filter((r) => r.shopping_list_items.length === 0)
        .map((r) => r.id);

      if (emptyRecipeIds.length > 0) {
        const { error: cleanupError } = await supabase
          .from("shopping_list_recipes")
          .delete()
          .in("id", emptyRecipeIds);

        if (cleanupError) throw cleanupError;
      }
    },
    onMutate: async ({ mode }) => ({
      previous: await optimisticUpdate(queryClient, (data) =>
        applyClear(data, mode),
      ),
    }),
    onError: (_err, _vars, context) => {
      rollback(queryClient, context?.previous);
    },
    onSettled: () => {
      invalidate(queryClient);
    },
  });

  const addRecipeMutation = useMutation({
    mutationFn: async ({
      recipeId,
      clearExisting,
    }: {
      recipeId: string;
      clearExisting: boolean;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Not authenticated");

      if (clearExisting) {
        await supabase.from("shopping_lists").delete().eq("user_id", user.id);
      }

      const { data: list, error: listError } = await supabase
        .from("shopping_lists")
        .upsert({ user_id: user.id }, { onConflict: "user_id" })
        .select("id")
        .single();

      if (listError) throw listError;

      const { data: listRecipe, error: linkError } = await supabase
        .from("shopping_list_recipes")
        .insert({ shopping_list_id: list.id, recipe_id: recipeId })
        .select("id")
        .single();

      if (linkError) throw linkError;

      const { data: ingredients, error: ingredientsError } = await supabase
        .from("ingredients")
        .select("id")
        .eq("recipe_id", recipeId);

      if (ingredientsError) throw ingredientsError;

      if (ingredients.length > 0) {
        const { error: itemsError } = await supabase
          .from("shopping_list_items")
          .insert(
            ingredients.map((ing) => ({
              shopping_list_id: list.id,
              shopping_list_recipe_id: listRecipe.id,
              ingredient_id: ing.id,
            })),
          );

        if (itemsError) throw itemsError;
      }
    },
    onSuccess: () => {
      invalidate(queryClient);
    },
  });

  const addCustomItemMutation = useMutation({
    mutationFn: async ({ name }: { name: string }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Not authenticated");

      const { data: list, error: listError } = await supabase
        .from("shopping_lists")
        .upsert({ user_id: user.id }, { onConflict: "user_id" })
        .select("id")
        .single();

      if (listError) throw listError;

      const aisle = await lookupAisle(name);

      const { error } = await supabase
        .from("shopping_list_custom_items")
        .insert({ shopping_list_id: list.id, name: name.trim(), aisle });

      if (error) throw error;
    },
    onMutate: async ({ name }) => ({
      previous: await optimisticUpdate(queryClient, (data) =>
        applyAddCustomItem(data, name),
      ),
    }),
    onError: (_err, _vars, context) => {
      rollback(queryClient, context?.previous);
    },
    onSettled: () => {
      invalidate(queryClient);
    },
  });

  const removeRecipeMutation = useMutation({
    mutationFn: async ({
      shoppingListRecipeId,
    }: {
      shoppingListRecipeId: string;
    }) => {
      const { error } = await supabase
        .from("shopping_list_recipes")
        .delete()
        .eq("id", shoppingListRecipeId);

      if (error) throw error;
    },
    onMutate: async ({ shoppingListRecipeId }) => ({
      previous: await optimisticUpdate(queryClient, (data) =>
        applyRemoveRecipe(data, shoppingListRecipeId),
      ),
    }),
    onError: (_err, _vars, context) => {
      rollback(queryClient, context?.previous);
    },
    onSettled: () => {
      invalidate(queryClient);
    },
  });

  return {
    toggle(
      itemId: string,
      isTicked: boolean,
      source: "recipe" | "custom",
    ): void {
      toggleMutation.mutate({ itemId, isTicked, source });
    },

    clear(mode: "ticked" | "all"): void {
      const cached =
        queryClient.getQueryData<ShoppingListData>(SHOPPING_LIST_KEY);
      if (!cached) return;
      clearMutation.mutate({ mode, shoppingListId: cached.id });
    },

    addRecipe(
      recipeId: string,
      clearExisting: boolean,
      onSuccess?: () => void,
    ): void {
      addRecipeMutation.mutate({ recipeId, clearExisting }, { onSuccess });
    },

    addCustomItem(name: string): void {
      addCustomItemMutation.mutate({ name });
    },

    removeRecipe(shoppingListRecipeId: string): void {
      removeRecipeMutation.mutate({ shoppingListRecipeId });
    },
  };
}
