import { Alert, Pressable } from "react-native";
import { IconSymbol } from "@/components/ui/icon-symbol";

export function ListMenu({
  onClearTicked,
  onClearAll,
}: {
  onClearTicked: () => void;
  onClearAll: () => void;
}) {
  function handlePress() {
    Alert.alert("Shopping list", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Clear ticked items", onPress: onClearTicked },
      {
        text: "Clear all",
        style: "destructive",
        onPress: onClearAll,
      },
    ]);
  }

  return (
    <Pressable onPress={handlePress} hitSlop={8}>
      <IconSymbol name="ellipsis.circle" size={24} color="#71717a" />
    </Pressable>
  );
}
