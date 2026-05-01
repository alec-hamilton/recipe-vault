import { Stack } from "expo-router";

export default function AddRecipeLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="from-url" />
    </Stack>
  );
}
