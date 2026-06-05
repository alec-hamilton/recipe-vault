import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Image } from "@/components/ui/image";
import { useResolvedImageUrl } from "@/hooks/use-image-url";
import { formatTime, totalTime } from "@/lib/format";
import type { ParsedRecipe } from "@/schemas/parsed-recipe";
import type { Tables } from "@/types/supabase";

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
  isEditing?: boolean;
  onEditDetails?: () => void;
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
  isEditing,
  onEditDetails,
  children,
}: RecipeContentProps) {
  const [activeTab, setActiveTab] = useState<Tab>("ingredients");
  const totalMinutes = totalTime(prep_time_minutes, cook_time_minutes);
  const resolvedImageUrl = useResolvedImageUrl(image_url);

  return (
    <View className="flex-1">
      <ScrollView className="flex-1">
        {resolvedImageUrl ? (
          <View className="relative h-72 bg-zinc-300">
            <Image
              source={{
                uri: resolvedImageUrl,
                cacheKey: image_url ?? undefined,
              }}
              className="h-full w-full"
              contentFit="cover"
            />
            {source_name ? (
              <View className="absolute bottom-4 left-4 rounded-full bg-zinc-900/70 px-3 py-1.5">
                <Text className="text-xs font-medium text-white">
                  {source_name}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <View className="px-5 pt-5">
          <View className="relative">
            {source_name ? (
              <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {source_name}
              </Text>
            ) : null}

            <Text className="mt-1 text-2xl font-bold text-zinc-900">
              {title}
            </Text>

            {description ? (
              <Text className="mt-2 text-base italic text-zinc-500">
                &ldquo;{description}&rdquo;
              </Text>
            ) : null}

            {isEditing && onEditDetails ? (
              <Pressable
                onPress={onEditDetails}
                className="absolute -right-1 -top-1 h-9 w-9 items-center justify-center rounded-full bg-zinc-200"
              >
                <IconSymbol name="pencil" size={16} color="#52525b" />
              </Pressable>
            ) : null}
          </View>

          <View className="mt-4 flex-row rounded-xl bg-zinc-100">
            {totalMinutes ? (
              <StatCell label="Time" value={formatTime(totalMinutes)} />
            ) : null}
            {servings ? (
              <StatCell label="Serves" value={String(servings)} />
            ) : null}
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
              ? groupIngredients(ingredients).map((group) => (
                  <View key={group.name ?? "__ungrouped"}>
                    {group.name ? (
                      <Text className="pb-1 pt-4 text-sm font-bold uppercase tracking-wide text-zinc-500">
                        {group.name}
                      </Text>
                    ) : null}
                    {group.items.map((ing) => (
                      <View
                        key={ing.position}
                        className="border-b border-zinc-100 py-3"
                      >
                        <IngredientText ingredient={ing} />
                      </View>
                    ))}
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

function groupIngredients(
  ingredients: Ingredient[],
): { name: string | null; items: Ingredient[] }[] {
  const groups: { name: string | null; items: Ingredient[] }[] = [];
  let current: (typeof groups)[number] | undefined;

  for (const ing of ingredients) {
    const name = "group_name" in ing ? (ing.group_name ?? null) : null;
    if (!current || current.name !== name) {
      current = { name, items: [] };
      groups.push(current);
    }
    current.items.push(ing);
  }

  return groups;
}

function renderDisplayText(displayText: string) {
  const parts = displayText.split("**");
  return parts.map((part, i) => {
    const isBold = i % 2 === 1;
    const text = part.replace(/[{}]/g, "");
    if (!text) return null;
    return isBold ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: parts are static from a fixed string, never reordered
      <Text key={i} className="font-semibold">
        {text}
      </Text>
    ) : (
      text
    );
  });
}

function IngredientText({ ingredient: ing }: { ingredient: Ingredient }) {
  if (ing.display_text) {
    return (
      <Text className="text-base text-zinc-900">
        {renderDisplayText(ing.display_text)}
      </Text>
    );
  }

  return <Text className="text-base text-zinc-900">{ing.raw_text}</Text>;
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
      {active ? <View className="mt-1 h-0.5 rounded-full bg-zinc-900" /> : null}
    </Pressable>
  );
}
