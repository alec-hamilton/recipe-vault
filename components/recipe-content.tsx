import { useState } from "react";
import { View, Text, ScrollView, Image, Pressable } from "react-native";
import { formatTime, totalTime } from "@/lib/format";
import type { Tables } from "@/types/supabase";
import type { ParsedRecipe } from "@/schemas/parsed-recipe";

type Ingredient = Tables<"ingredients"> | ParsedRecipe["ingredients"][number];
type Step = Tables<"steps"> | ParsedRecipe["steps"][number];

type RecipeContentProps = {
  title: string;
  description?: string | null;
  image_url?: string | null;
  source_name?: string | null;
  servings?: number | null;
  prep_time_minutes?: number | null;
  cook_time_minutes?: number | null;
  ingredients: Ingredient[];
  steps: Step[];
  children?: React.ReactNode;
};

type Tab = "ingredients" | "steps";

export function RecipeContent({
  title,
  description,
  image_url,
  source_name,
  servings,
  prep_time_minutes,
  cook_time_minutes,
  ingredients,
  steps,
  children,
}: RecipeContentProps) {
  const [activeTab, setActiveTab] = useState<Tab>("ingredients");
  const totalMinutes = totalTime(prep_time_minutes, cook_time_minutes);

  return (
    <View className="flex-1">
      <ScrollView className="flex-1">
        {image_url ? (
          <View className="relative h-72 bg-zinc-300">
            <Image
              source={{ uri: image_url }}
              className="h-full w-full"
              resizeMode="cover"
            />
            {source_name ? (
              <View className="absolute bottom-4 left-4 rounded-full bg-zinc-900/70 px-3 py-1.5">
                <Text className="text-xs font-medium text-white">
                  {source_name}
                </Text>
              </View>
            ) : undefined}
          </View>
        ) : undefined}

        <View className="px-5 pt-5">
          {source_name ? (
            <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {source_name}
            </Text>
          ) : undefined}

          <Text className="mt-1 text-2xl font-bold text-zinc-900">
            {title}
          </Text>

          {description ? (
            <Text className="mt-2 text-base italic text-zinc-500">
              &ldquo;{description}&rdquo;
            </Text>
          ) : undefined}

          <View className="mt-4 flex-row rounded-xl bg-zinc-100">
            {totalMinutes ? (
              <StatCell label="Time" value={formatTime(totalMinutes)} />
            ) : undefined}
            {servings ? (
              <StatCell label="Serves" value={String(servings)} />
            ) : undefined}
            <StatCell label="Items" value={String(ingredients.length)} />
          </View>

          <View className="mt-5 flex-row border-b border-zinc-200">
            <TabButton
              label="Ingredients"
              count={ingredients.length}
              active={activeTab === "ingredients"}
              onPress={() => setActiveTab("ingredients")}
            />
            <TabButton
              label="Steps"
              count={steps.length}
              active={activeTab === "steps"}
              onPress={() => setActiveTab("steps")}
            />
          </View>

          <View className="pb-32 pt-2">
            {activeTab === "ingredients"
              ? ingredients.map((ing) => (
                  <View
                    key={ing.position}
                    className="flex-row items-center justify-between border-b border-zinc-100 py-3"
                  >
                    <Text className="flex-1 text-base text-zinc-900">
                      {ing.name ?? ing.raw_text}
                      {ing.preparation ? (
                        <Text className="text-zinc-400">
                          , {ing.preparation}
                        </Text>
                      ) : undefined}
                    </Text>
                    {ing.quantity || ing.unit ? (
                      <Text className="ml-4 text-base text-zinc-500">
                        {[ing.quantity, ing.unit].filter(Boolean).join(" ")}
                      </Text>
                    ) : undefined}
                  </View>
                ))
              : steps.map((step) => (
                  <View key={step.position} className="flex-row py-4">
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

      {children}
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
      {active ? (
        <View className="mt-1 h-0.5 rounded-full bg-zinc-900" />
      ) : undefined}
    </Pressable>
  );
}
