import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useParseRecipe } from "@/hooks/use-parse-recipe";
import { useSaveRecipe } from "@/hooks/use-save-recipe";
import { formatTime, totalTime } from "@/lib/format";

export default function FromUrlScreen() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const {
    mutate: parse,
    data: recipe,
    isPending: isParsing,
    error: parseError,
    reset: resetParse,
  } = useParseRecipe();
  const {
    mutate: save,
    isPending: isSaving,
    error: saveError,
  } = useSaveRecipe();

  const canParse = url.trim().length > 0 && !isParsing;

  function handleUrlChange(text: string) {
    setUrl(text);
    if (recipe) resetParse();
  }

  function handleParse() {
    parse(url.trim());
  }

  function handleSave() {
    if (!recipe) return;
    save(recipe, { onSuccess: () => router.dismissAll() });
  }

  const totalMinutes = recipe
    ? totalTime(recipe.prep_time_minutes, recipe.cook_time_minutes)
    : undefined;

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50">
      <View className="flex-row items-center justify-between px-5 pt-2">
        <Pressable onPress={() => router.back()}>
          <Text className="text-base text-violet-600">Cancel</Text>
        </Pressable>
        {recipe && (
          <Pressable onPress={handleSave} disabled={isSaving}>
            <Text className="text-base font-semibold text-violet-600">
              {isSaving ? "Saving..." : "Save"}
            </Text>
          </Pressable>
        )}
      </View>

      <View className="px-5 pt-4">
        <Text className="text-3xl font-bold text-zinc-900">From URL</Text>
      </View>

      <View className="mt-5 px-5">
        <View className="rounded-2xl bg-white p-4">
          <Text className="text-xs font-medium uppercase tracking-wide text-zinc-400">
            URL
          </Text>
          <TextInput
            value={url}
            onChangeText={handleUrlChange}
            placeholder="https://example.com/recipe"
            placeholderTextColor="#a1a1aa"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            onSubmitEditing={canParse ? handleParse : undefined}
            className="mt-1 text-base text-zinc-900"
          />
        </View>

        <Pressable
          onPress={handleParse}
          disabled={!canParse}
          className={`mt-3 items-center rounded-2xl py-3 ${canParse ? "bg-zinc-900" : "bg-zinc-300"}`}
        >
          {isParsing ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-base font-semibold text-white">
              Parse recipe
            </Text>
          )}
        </Pressable>

        {(parseError || saveError) && (
          <Text className="mt-3 text-sm text-red-600">
            {(parseError || saveError)?.message}
          </Text>
        )}

        {recipe && (
          <View className="mt-5">
            <Text className="text-xs font-medium uppercase tracking-wide text-zinc-400">
              Preview
            </Text>

            <View className="mt-2 rounded-2xl bg-white p-4">
              <View className="flex-row">
                <View className="h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-zinc-200">
                  {recipe.image_url ? (
                    <Image
                      source={{ uri: recipe.image_url }}
                      className="h-full w-full"
                      resizeMode="cover"
                    />
                  ) : undefined}
                  {totalMinutes && (
                    <View className="absolute bottom-1 left-1 rounded bg-zinc-900/80 px-1.5 py-0.5">
                      <Text className="text-xs font-medium text-white">
                        {formatTime(totalMinutes)}
                      </Text>
                    </View>
                  )}
                </View>

                <View className="ml-3 flex-1 justify-center">
                  <Text
                    className="text-base font-semibold text-zinc-900"
                    numberOfLines={2}
                  >
                    {recipe.title}
                  </Text>
                  {recipe.source_name && (
                    <View className="mt-0.5 flex-row items-center">
                      <IconSymbol name="link" size={12} color="#a1a1aa" />
                      <Text className="ml-1 text-sm text-zinc-500">
                        {recipe.source_name}
                      </Text>
                    </View>
                  )}
                  <Text className="mt-0.5 text-sm text-zinc-500">
                    {[
                      totalMinutes ? formatTime(totalMinutes) : undefined,
                      recipe.servings ? `serves ${recipe.servings}` : undefined,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
              </View>

              <View className="mt-4 border-t border-zinc-100 pt-3">
                <SummaryRow
                  label="Ingredients"
                  value={`${recipe.ingredients.length} found`}
                />
                <SummaryRow
                  label="Steps"
                  value={`${recipe.steps.length} found`}
                />
              </View>
            </View>

            <Text className="mt-3 text-sm text-zinc-500">
              Parsed from page markup. Tap Save to add to your library.
            </Text>
          </View>
        )}
      </View>

      {recipe && (
        <View className="mt-auto px-5 pb-4">
          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            className={`items-center rounded-2xl py-4 ${isSaving ? "bg-zinc-400" : "bg-zinc-900"}`}
          >
            {isSaving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-base font-semibold text-white">
                Save to library
              </Text>
            )}
          </Pressable>
        </View>
      )}
    </StyledSafeAreaView>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-2">
      <View className="flex-row items-center">
        <View className="h-2 w-2 rounded-full bg-green-600" />
        <Text className="ml-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
          {label}
        </Text>
      </View>
      <Text className="text-sm font-medium text-zinc-700">{value}</Text>
    </View>
  );
}
