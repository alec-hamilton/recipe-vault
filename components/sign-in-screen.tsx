import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { signInWithGoogle } from "@/lib/auth";

export function SignInScreen() {
  const [isSigningIn, setIsSigningIn] = useState(false);

  async function handleGoogleSignIn() {
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch {
      Alert.alert("Sign in failed", "Something went wrong. Please try again.");
    } finally {
      setIsSigningIn(false);
    }
  }

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50">
      <View className="flex-1 items-center justify-center px-8">
        <Text className="text-4xl font-bold text-zinc-900">Recipe Vault</Text>
        <Text className="mt-2 text-base text-zinc-500">
          Your recipes, all in one place.
        </Text>
      </View>

      <View className="px-8 pb-8 gap-3">
        {isSigningIn ? (
          <ActivityIndicator size="large" color="#7c3aed" />
        ) : (
          <Pressable
            onPress={handleGoogleSignIn}
            className="h-[50px] items-center justify-center rounded-xl border border-zinc-300 bg-white"
          >
            <Text className="text-base font-semibold text-zinc-900">
              Sign in with Google
            </Text>
          </Pressable>
        )}
      </View>
    </StyledSafeAreaView>
  );
}
