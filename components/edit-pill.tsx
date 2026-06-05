import { Pressable, Text } from "react-native";
import { IconSymbol } from "@/components/ui/icon-symbol";

export function EditPill({
  isEditing,
  onPress,
}: {
  isEditing: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center gap-1.5 rounded-full px-3.5 py-2 ${
        isEditing ? "bg-violet-100" : "bg-zinc-100"
      }`}
    >
      <IconSymbol
        name="pencil"
        size={14}
        color={isEditing ? "#7c3aed" : "#52525b"}
      />
      <Text
        className={`text-sm font-semibold ${
          isEditing ? "text-violet-600" : "text-zinc-600"
        }`}
      >
        {isEditing ? "Done" : "Edit"}
      </Text>
    </Pressable>
  );
}
