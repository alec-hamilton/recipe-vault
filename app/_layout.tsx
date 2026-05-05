import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import "../global.css";
import { useDevAuth } from "@/hooks/use-dev-auth";
import { queryClient, asyncStoragePersister } from "@/lib/query-client";
import { shoppingListKey } from "@/lib/shopping-list-cache";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const { isReady } = useDevAuth();

  if (!isReady) return null;

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: asyncStoragePersister,
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.queryKey[0] === shoppingListKey[0],
        },
      }}
    >
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="add-recipe"
          options={{
            presentation: "modal",
            headerShown: false,
          }}
        />
        <Stack.Screen name="recipe/[id]" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </PersistQueryClientProvider>
  );
}
