import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function NotFoundScreen() {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-slate-100 p-6">
      <Text className="text-xl font-bold text-slate-900">Page not found</Text>
      <Text className="text-center text-sm text-slate-500">
        This route does not exist in Scratch Studio.
      </Text>
      <Link
        href="/"
        className="mt-2 rounded-lg bg-violet-600 px-4 py-2 font-semibold text-white"
      >
        Back to Editor
      </Link>
    </View>
  );
}
