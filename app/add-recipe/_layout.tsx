import { Stack } from "expo-router";
import { ParsedRecipeProvider } from "@/contexts/parsed-recipe";

export default function AddRecipeLayout() {
  return (
    <ParsedRecipeProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="from-url" />
        <Stack.Screen name="from-photo" />
        <Stack.Screen name="review" />
        <Stack.Screen
          name="edit-details"
          options={{
            presentation: "formSheet",
            sheetAllowedDetents: "fitToContents" as const,
            sheetGrabberVisible: true,
          }}
        />
      </Stack>
    </ParsedRecipeProvider>
  );
}
