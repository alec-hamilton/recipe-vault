import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import * as SplashScreen from "expo-splash-screen";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import "../global.css";
import { AuthProvider, useAuth } from "@/contexts/auth";
import { queryClient, asyncStoragePersister } from "@/lib/query-client";
import { shoppingListKey } from "@/lib/shopping-list-cache";
import { SignInScreen } from "@/components/sign-in-screen";
import { useEffect } from "react";

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: "(tabs)",
};

function AppContent() {
  const { session, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  if (isLoading) return undefined;

  if (!session) return <SignInScreen />;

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

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
