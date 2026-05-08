import type { QueryClient } from "@tanstack/react-query";
import type { ShoppingListData } from "@/queries/use-shopping-list";

export const shoppingListKey = ["shopping-list"];

export function optimisticUpdate(
  queryClient: QueryClient,
  updater: (data: ShoppingListData) => ShoppingListData | null,
): ShoppingListData | undefined {
  queryClient.cancelQueries({ queryKey: shoppingListKey });

  const previous = queryClient.getQueryData<ShoppingListData>(shoppingListKey);

  if (previous) {
    queryClient.setQueryData(
      shoppingListKey,
      updater(structuredClone(previous)),
    );
  }

  return previous;
}

export function rollback(
  queryClient: QueryClient,
  previous: ShoppingListData | undefined,
): void {
  if (previous) {
    queryClient.setQueryData(shoppingListKey, previous);
  }
}

export function invalidate(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: shoppingListKey });
}
