import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { IconSymbol } from "@/components/ui/icon-symbol";

export function EmptyState() {
  const router = useRouter();

  return (
    <View className="flex-1 items-center justify-center px-6">
      <IconSymbol name="cart.fill" size={48} color="#d4d4d8" />
      <Text className="mt-4 text-lg font-semibold text-zinc-900">
        Your shopping list is empty
      </Text>
      <Text className="mt-1 text-center text-sm text-zinc-500">
        Add recipes to build your shopping list
      </Text>
      <Pressable
        onPress={() => router.push("/(tabs)")}
        className="mt-6 rounded-full bg-violet-600 px-6 py-3"
      >
        <Text className="text-sm font-semibold text-white">
          Browse recipes
        </Text>
      </Pressable>
    </View>
  );
}
