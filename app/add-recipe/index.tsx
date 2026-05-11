import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { IconSymbol } from "@/components/ui/icon-symbol";

type MethodOption = {
  icon: "camera.fill" | "link" | "pencil";
  iconBg: string;
  title: string;
  subtitle: string;
  disabled?: boolean;
  onPress?: () => void;
};

export default function AddRecipeScreen() {
  const router = useRouter();

  const options: MethodOption[] = [
    {
      icon: "camera.fill",
      iconBg: "bg-zinc-900",
      title: "Photo from cookbook",
      subtitle: "Snap the page — we'll read the title, ingredients and steps.",
      onPress: () => router.push("/add-recipe/from-photo"),
    },
    {
      icon: "link",
      iconBg: "bg-violet-100",
      title: "Paste a URL",
      subtitle: "Works with most recipe sites — or use Share from Safari.",
      onPress: () => router.push("/add-recipe/from-url"),
    },
    {
      icon: "pencil",
      iconBg: "bg-zinc-100",
      title: "Type it in",
      subtitle: "For handwritten cards or family recipes.",
      disabled: true,
    },
  ];

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50">
      <View className="px-5 pt-2">
        <Pressable onPress={() => router.back()}>
          <Text className="text-base text-violet-600">Cancel</Text>
        </Pressable>

        <Text className="mt-4 text-3xl font-bold text-zinc-900">
          Add recipe
        </Text>
        <Text className="mt-1 text-base text-zinc-500">
          Where is this recipe coming from?
        </Text>
      </View>

      <View className="mt-5 gap-3 px-5">
        {options.map((option) => (
          <Pressable
            key={option.title}
            onPress={option.disabled ? undefined : option.onPress}
            className={`flex-row items-center rounded-2xl bg-white p-4 ${option.disabled ? "opacity-40" : ""}`}
          >
            <View
              className={`h-14 w-14 items-center justify-center rounded-xl ${option.iconBg}`}
            >
              <IconSymbol
                name={option.icon}
                size={24}
                color={option.iconBg === "bg-zinc-900" ? "white" : "#71717a"}
              />
            </View>
            <View className="ml-4 flex-1">
              <Text className="text-base font-semibold text-zinc-900">
                {option.title}
              </Text>
              <Text className="mt-0.5 text-sm text-zinc-500">
                {option.subtitle}
              </Text>
            </View>
            <IconSymbol name="chevron.right" size={16} color="#a1a1aa" />
          </Pressable>
        ))}
      </View>
    </StyledSafeAreaView>
  );
}
