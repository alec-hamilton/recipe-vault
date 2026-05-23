import { useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { WebViewMessageEvent } from "react-native-webview";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useParsedRecipe } from "@/contexts/parsed-recipe";
import { useParseRecipe } from "@/mutations/use-parse-recipe";

function ensureHttps(input: string) {
  const trimmed = input.trim();
  if (/^http:\/\//i.test(trimmed)) return trimmed.replace(/^http:/i, "https:");
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function FromUrlScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setRecipe } = useParsedRecipe();
  const webViewRef = useRef<WebView>(null);

  const [currentUrl, setCurrentUrl] = useState("https://www.google.com");
  const [addressBarText, setAddressBarText] = useState("google.com");
  const [isEditing, setIsEditing] = useState(false);
  const [extractingHtml, setExtractingHtml] = useState(false);

  const {
    mutate: parse,
    isPending: isParsing,
    error: parseError,
    reset: resetParse,
  } = useParseRecipe();

  const onNavigationStateChange = useCallback(
    (nav: WebViewNavigation) => {
      if (nav.url) {
        setCurrentUrl(nav.url);
        if (!isEditing) {
          setAddressBarText(nav.url.replace(/^https?:\/\/(www\.)?/, ""));
        }
      }
    },
    [isEditing],
  );

  function handleAddressSubmit() {
    const url = ensureHttps(addressBarText);
    setCurrentUrl(url);
    webViewRef.current?.injectJavaScript(
      `window.location.href = ${JSON.stringify(url)}; true;`,
    );
    setIsEditing(false);
    Keyboard.dismiss();
  }

  function handleSave() {
    resetParse();
    setExtractingHtml(true);
    webViewRef.current?.injectJavaScript(
      `window.ReactNativeWebView.postMessage(JSON.stringify({ type: "recipe-html", html: document.documentElement.outerHTML })); true;`,
    );
  }

  function onMessage(event: WebViewMessageEvent) {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      if (message.type !== "recipe-html") return;

      setExtractingHtml(false);
      parse(
        { url: currentUrl, html: message.html },
        {
          onSuccess: (data) => {
            setRecipe(data);
            router.push("/add-recipe/review");
          },
        },
      );
    } catch {
      // ignore non-JSON messages from pages
    }
  }

  const isBusy = extractingHtml || isParsing;

  return (
    <View className="flex-1 bg-stone-50">
      {/* Header */}
      <View
        style={{ paddingTop: insets.top }}
        className="bg-white border-b border-zinc-200"
      >
        <View className="flex-row items-center gap-2 px-3 pb-2 pt-1">
          <Pressable onPress={() => router.back()} className="p-1">
            <IconSymbol name="chevron.left" size={22} color="#7c3aed" />
          </Pressable>

          <View className="flex-1 flex-row items-center rounded-lg bg-zinc-100 px-3 py-2">
            <TextInput
              value={addressBarText}
              onChangeText={setAddressBarText}
              onFocus={() => {
                setIsEditing(true);
                setAddressBarText(currentUrl);
              }}
              onBlur={() => setIsEditing(false)}
              onSubmitEditing={handleAddressSubmit}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              selectTextOnFocus
              className="flex-1 text-sm text-zinc-900"
              style={Platform.OS === "ios" ? { paddingVertical: 0 } : undefined}
            />
          </View>

          <Pressable
            onPress={() => webViewRef.current?.reload()}
            className="p-1"
          >
            <IconSymbol name="arrow.clockwise" size={20} color="#71717a" />
          </Pressable>
        </View>
      </View>

      {/* WebView */}
      <WebView
        ref={webViewRef}
        source={{ uri: currentUrl }}
        onNavigationStateChange={onNavigationStateChange}
        onMessage={onMessage}
        className="flex-1"
      />

      {/* Floating save button */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="absolute bottom-0 left-0 right-0 px-5"
      >
        {parseError ? (
          <View className="mb-2 rounded-xl bg-red-50 px-4 py-2">
            <Text className="text-sm text-red-600">{parseError.message}</Text>
          </View>
        ) : null}

        <Pressable
          onPress={handleSave}
          disabled={isBusy}
          className={`items-center rounded-2xl py-3.5 shadow-lg ${
            isBusy ? "bg-zinc-400" : "bg-zinc-900"
          }`}
        >
          {isBusy ? (
            <View className="flex-row items-center gap-2">
              <ActivityIndicator color="white" size="small" />
              <Text className="text-base font-semibold text-white">
                Parsing…
              </Text>
            </View>
          ) : (
            <Text className="text-base font-semibold text-white">
              Save Recipe
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
