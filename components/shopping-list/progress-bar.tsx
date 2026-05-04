import { View } from "react-native";

export function ProgressBar({
  ticked,
  total,
}: {
  ticked: number;
  total: number;
}) {
  const percentage = total > 0 ? (ticked / total) * 100 : 0;

  return (
    <View className="mx-5 mb-4 h-1 overflow-hidden rounded-full bg-zinc-200">
      <View
        className="h-full rounded-full bg-violet-600"
        style={{ width: `${percentage}%` }}
      />
    </View>
  );
}
