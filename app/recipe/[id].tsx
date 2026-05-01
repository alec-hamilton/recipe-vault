import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useRecipe } from "@/hooks/use-recipe";
import { formatTime, totalTime } from "@/lib/format";

type Tab = "ingredients" | "steps";

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: recipe, isLoading } = useRecipe(id);
  const [activeTab, setActiveTab] = useState<Tab>("ingredients");

  if (isLoading || !recipe) {
    return (
      <View className="flex-1 items-center justify-center bg-stone-50">
        <ActivityIndicator />
      </View>
    );
  }

  const totalMinutes = totalTime(recipe.prep_time_minutes, recipe.cook_time_minutes);

  return (
    <View className="flex-1 bg-stone-50">
      <ScrollView className="flex-1">
        <View className="relative h-72 bg-zinc-300">
          {recipe.image_url ? (
            <Image
              source={{ uri: recipe.image_url }}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : undefined}

          <View className="absolute left-4 top-14">
            <Pressable
              onPress={() => router.back()}
              className="h-10 w-10 items-center justify-center rounded-full bg-white/90"
            >
              <IconSymbol name="chevron.left" size={20} color="#18181b" />
            </Pressable>
          </View>

          {recipe.source_name && (
            <View className="absolute bottom-4 left-4 rounded-full bg-zinc-900/70 px-3 py-1.5">
              <Text className="text-xs font-medium text-white">
                {recipe.source_name}
              </Text>
            </View>
          )}
        </View>

        <View className="px-5 pt-5">
          {recipe.source_name && (
            <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {recipe.source_name}
            </Text>
          )}

          <Text className="mt-1 text-2xl font-bold text-zinc-900">
            {recipe.title}
          </Text>

          {recipe.description && (
            <Text className="mt-2 text-base italic text-zinc-500">
              &ldquo;{recipe.description}&rdquo;
            </Text>
          )}

          <View className="mt-4 flex-row rounded-xl bg-zinc-100">
            {totalMinutes && (
              <StatCell label="Time" value={formatTime(totalMinutes)} />
            )}
            {recipe.servings && (
              <StatCell label="Serves" value={String(recipe.servings)} />
            )}
            <StatCell label="Items" value={String(recipe.ingredients.length)} />
          </View>

          <View className="mt-5 flex-row border-b border-zinc-200">
            <TabButton
              label="Ingredients"
              count={recipe.ingredients.length}
              active={activeTab === "ingredients"}
              onPress={() => setActiveTab("ingredients")}
            />
            <TabButton
              label="Steps"
              count={recipe.steps.length}
              active={activeTab === "steps"}
              onPress={() => setActiveTab("steps")}
            />
          </View>

          <View className="pb-32 pt-2">
            {activeTab === "ingredients"
              ? recipe.ingredients.map((ing) => (
                  <View
                    key={ing.id}
                    className="flex-row items-center justify-between border-b border-zinc-100 py-3"
                  >
                    <Text className="flex-1 text-base text-zinc-900">
                      {ing.name ?? ing.raw_text}
                      {ing.preparation && (
                        <Text className="text-zinc-400">
                          , {ing.preparation}
                        </Text>
                      )}
                    </Text>
                    {(ing.quantity || ing.unit) && (
                      <Text className="ml-4 text-base text-zinc-500">
                        {[ing.quantity, ing.unit].filter(Boolean).join(" ")}
                      </Text>
                    )}
                  </View>
                ))
              : recipe.steps.map((step) => (
                  <View key={step.id} className="flex-row py-4">
                    <View className="h-8 w-8 items-center justify-center rounded-full bg-zinc-900">
                      <Text className="text-sm font-semibold text-white">
                        {step.position + 1}
                      </Text>
                    </View>
                    <Text className="ml-4 flex-1 text-base leading-6 text-zinc-900">
                      {step.instruction}
                    </Text>
                  </View>
                ))}
          </View>
        </View>
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 px-5 pb-8 pt-3">
        <View className="flex-row items-center justify-between rounded-2xl bg-zinc-900 px-5 py-4">
          <View>
            <Text className="text-base font-semibold text-white">
              Cook this
            </Text>
            <Text className="text-xs uppercase tracking-wide text-zinc-400">
              Add {recipe.ingredients.length} items to shopping
            </Text>
          </View>
          <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
            <IconSymbol name="chevron.right" size={18} color="#18181b" />
          </View>
        </View>
      </View>
    </View>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center py-3">
      <Text className="text-lg font-bold text-zinc-900">{value}</Text>
      <Text className="text-xs uppercase tracking-wide text-zinc-500">
        {label}
      </Text>
    </View>
  );
}

function TabButton({
  label,
  count,
  active,
  onPress,
}: {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} className="mr-6 pb-2">
      <Text
        className={`text-base ${active ? "font-semibold text-zinc-900" : "text-zinc-400"}`}
      >
        {label}{" "}
        <Text className={active ? "text-zinc-900" : "text-zinc-400"}>
          {count}
        </Text>
      </Text>
      {active && <View className="mt-1 h-0.5 rounded-full bg-zinc-900" />}
    </Pressable>
  );
}
