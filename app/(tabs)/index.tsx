import { View, Text } from 'react-native';
import { StyledSafeAreaView } from '@/components/safe-area-view';

export default function RecipesScreen() {
  return (
    <StyledSafeAreaView className="flex-1 bg-white dark:bg-zinc-900">
      <View className="flex-1 items-center justify-center px-6">
        <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Recipes
        </Text>
        <Text className="mt-2 text-zinc-500 dark:text-zinc-400">
          Your saved recipes will appear here.
        </Text>
      </View>
    </StyledSafeAreaView>
  );
}
