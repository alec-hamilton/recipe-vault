import { Stack } from "expo-router";

export default function RecipeLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="[id]" />
      <Stack.Screen
        name="edit-details"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: "fitToContents" as const,
          sheetGrabberVisible: true,
        }}
      />
    </Stack>
  );
}
