import { Alert, Pressable, Text, View } from "react-native";
import { StyledSafeAreaView } from "@/components/safe-area-view";
import { useAuth } from "@/contexts/auth";
import { useDeleteAccount } from "@/mutations/use-delete-account";

export default function ProfileScreen() {
  const { session, signOut } = useAuth();
  const deleteAccount = useDeleteAccount();

  const user = session?.user;
  const displayName =
    user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  const email = user?.email;

  function handleDeleteAccount() {
    Alert.alert(
      "Delete account?",
      "This will permanently delete your account and all your recipes. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAccount.mutateAsync();
              await signOut();
            } catch {
              Alert.alert(
                "Error",
                "Failed to delete account. Please try again.",
              );
            }
          },
        },
      ],
    );
  }

  return (
    <StyledSafeAreaView className="flex-1 bg-stone-50">
      <View className="px-5 pb-2 pt-2">
        <Text className="text-3xl font-bold text-zinc-900">Profile</Text>
      </View>

      <View className="flex-1 px-5 pt-6">
        <View className="rounded-2xl bg-white p-5">
          {displayName && (
            <Text className="text-lg font-semibold text-zinc-900">
              {displayName}
            </Text>
          )}
          {email && (
            <Text
              className={`text-sm text-zinc-500${displayName ? " mt-1" : ""}`}
            >
              {email}
            </Text>
          )}
        </View>

        <View className="mt-6 gap-3">
          <Pressable
            onPress={signOut}
            className="h-[50px] items-center justify-center rounded-xl bg-zinc-900"
          >
            <Text className="text-base font-semibold text-white">Sign out</Text>
          </Pressable>

          <Pressable
            onPress={handleDeleteAccount}
            className="h-[50px] items-center justify-center rounded-xl"
          >
            <Text className="text-base font-semibold text-red-600">
              Delete account
            </Text>
          </Pressable>
        </View>
      </View>
    </StyledSafeAreaView>
  );
}
