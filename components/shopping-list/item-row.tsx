import { Pressable, Text, View } from "react-native";
import { IconSymbol } from "@/components/ui/icon-symbol";
import type { ShoppingItem } from "@/lib/shopping-list";

export function ItemRow({
  item,
  onToggle,
}: {
  item: ShoppingItem;
  onToggle: (
    itemId: string,
    isTicked: boolean,
    source: "recipe" | "custom",
  ) => void;
}) {
  return (
    <Pressable
      onPress={() => onToggle(item.itemId, !item.isTicked, item.source)}
      className={`flex-row items-center px-5 py-3 ${
        item.isTicked ? "bg-violet-50" : ""
      }`}
    >
      <View
        className={`h-7 w-7 items-center justify-center rounded-full border-2 ${
          item.isTicked
            ? "border-violet-600 bg-violet-600"
            : "border-zinc-300 bg-white"
        }`}
      >
        {item.isTicked ? (
          <IconSymbol name="checkmark" size={14} color="#ffffff" />
        ) : null}
      </View>

      <View className="ml-3 flex-1">
        <Text
          className={`text-base font-medium ${
            item.isTicked ? "text-zinc-400 line-through" : "text-zinc-900"
          }`}
        >
          {item.displayName}
        </Text>
      </View>

      {item.quantity ? (
        <Text
          className={`text-sm ${
            item.isTicked ? "text-zinc-400 line-through" : "text-zinc-600"
          }`}
        >
          {item.quantity}
        </Text>
      ) : null}
    </Pressable>
  );
}
