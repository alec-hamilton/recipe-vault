import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { useParseRecipe } from "@/mutations/use-parse-recipe";
import { useParsedRecipe } from "@/contexts/parsed-recipe";

export default function FromUrlScreen() {
  const router = useRouter();
  const { setRecipe } = useParsedRecipe();
  const [url, setUrl] = useState("");
  const {
    mutate: parse,
    isPending: isParsing,
    error: parseError,
    reset: resetParse,
  } = useParseRecipe();

  const canParse = url.trim().length > 0 && !isParsing;

  function handleUrlChange(text: string) {
    setUrl(text);
    resetParse();
  }

  function handleParse() {
    parse(url.trim(), {
      onSuccess: (data) => {
        setRecipe(data);
        router.push("/add-recipe/review");
      },
    });
  }

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50">
      <View className="flex-row items-center justify-between px-5 pt-2">
        <Pressable onPress={() => router.back()}>
          <Text className="text-base text-violet-600">Cancel</Text>
        </Pressable>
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

        {parseError ? (
          <Text className="mt-3 text-sm text-red-600">
            {parseError.message}
          </Text>
        ) : undefined}
      </View>
    </StyledSafeAreaView>
  );
}
