import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Image } from "@/components/ui/image";
import { useParsedRecipe } from "@/contexts/parsed-recipe";
import { useParseRecipeImage } from "@/mutations/use-parse-recipe-image";

type SelectedImage = {
  uri: string;
  base64: string;
};

export default function FromPhotoScreen() {
  const router = useRouter();
  const { setRecipe, setImageBase64 } = useParsedRecipe();
  const [images, setImages] = useState<SelectedImage[]>([]);
  const {
    mutate: parse,
    isPending: isParsing,
    error: parseError,
    reset: resetParse,
  } = useParseRecipeImage();

  const canParse = images.length > 0 && !isParsing;
  const canAddMore = images.length < 3;

  // TODO: test extraction accuracy at different quality/size combos (e.g. 0.5/1500px, 0.3/1200px)
  async function resizeForParsing(uri: string) {
    const ref = await ImageManipulator.manipulate(uri)
      .resize({ width: 1500 })
      .renderAsync();
    return ref.saveAsync({
      compress: 0.7,
      format: SaveFormat.JPEG,
      base64: true,
    });
  }

  async function pickFromLibrary() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 3 - images.length,
      exif: false,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });

    if (result.canceled) return;

    const resized = await Promise.all(
      result.assets.map((a) => resizeForParsing(a.uri)),
    );
    const newImages = resized.flatMap((r) =>
      r.base64 ? [{ uri: r.uri, base64: r.base64 }] : [],
    );

    setImages((prev) => [...prev, ...newImages].slice(0, 3));
    resetParse();
  }

  async function takePhoto() {
    const result = await ImagePicker.launchCameraAsync({ exif: false });

    if (result.canceled) return;

    const resized = await resizeForParsing(result.assets[0].uri);
    if (!resized.base64) return;

    const base64 = resized.base64;
    setImages((prev) => [...prev, { uri: resized.uri, base64 }].slice(0, 3));
    resetParse();
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
    resetParse();
  }

  // TODO: think about streaming the data back into the review screen
  function handleParse() {
    parse(
      images.map((img) => img.base64),
      {
        onSuccess: (data) => {
          setRecipe({ ...data, image_url: images[0]?.uri ?? data.image_url });
          setImageBase64(images[0]?.base64);
          router.push("/add-recipe/review");
        },
      },
    );
  }

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50">
      <View className="flex-row items-center justify-between px-5 pt-2">
        <Pressable onPress={() => router.back()}>
          <Text className="text-base text-violet-600">Cancel</Text>
        </Pressable>
      </View>

      <View className="px-5 pt-4">
        <Text className="text-3xl font-bold text-zinc-900">From Photo</Text>
      </View>

      <View className="mt-5 px-5">
        {images.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-3"
            contentContainerClassName="gap-3 pt-2 pr-2"
          >
            {images.map((img, i) => (
              <View key={img.uri} className="relative">
                <Image
                  source={img.uri}
                  className="h-24 w-24 rounded-xl"
                  contentFit="cover"
                />
                <Pressable
                  onPress={() => removeImage(i)}
                  className="absolute -right-2 -top-2 h-6 w-6 items-center justify-center rounded-full bg-zinc-900"
                >
                  <IconSymbol name="xmark" size={12} color="white" />
                </Pressable>
                <View className="absolute bottom-1 left-1 rounded bg-zinc-900/80 px-1.5 py-0.5">
                  <Text className="text-xs font-medium text-white">
                    {i + 1}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : null}

        {canAddMore ? (
          <View className="flex-row gap-3">
            <Pressable
              onPress={pickFromLibrary}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-white py-3"
            >
              <IconSymbol name="photo" size={18} color="#71717a" />
              <Text className="text-sm font-medium text-zinc-600">
                Choose photos
              </Text>
            </Pressable>
            <Pressable
              onPress={takePhoto}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-white py-3"
            >
              <IconSymbol name="camera.fill" size={18} color="#71717a" />
              <Text className="text-sm font-medium text-zinc-600">
                Take photo
              </Text>
            </Pressable>
          </View>
        ) : null}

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
        ) : null}
      </View>
    </StyledSafeAreaView>
  );
}
