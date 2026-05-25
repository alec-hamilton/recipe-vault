import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import "../global.css";
import { useEffect } from "react";
import { SignInScreen } from "@/components/sign-in-screen";
import { AuthProvider, useAuth } from "@/contexts/auth";
import { asyncStoragePersister, queryClient } from "@/lib/query-client";
import { shoppingListKey } from "@/queries/use-shopping-list";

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

  if (isLoading) return null;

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
