import { Text, View } from "react-native";
import { aisleProgress, type ShoppingItem } from "@/lib/shopping-list";

export function AisleSectionHeader({
  aisle,
  items,
}: {
  aisle: string;
  items: ShoppingItem[];
}) {
  const { ticked, total } = aisleProgress(items);

  return (
    <View className="flex-row items-center justify-between bg-stone-200 px-5 py-2">
      <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {aisle}
      </Text>
      <Text className="text-xs text-zinc-400">
        {ticked}/{total}
      </Text>
    </View>
  );
}
