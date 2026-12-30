import { Pressable, Text, View } from 'react-native';

import { useEditor } from '../hooks/use-editor';

export function EditorHeader() {
  const { state, addSprite } = useEditor();

  return (
    <View className="h-14 flex-row items-center justify-between border-b border-slate-200 bg-white px-4">
      <Text className="text-lg font-bold text-slate-900">Animation editor</Text>

      <View className="flex-row items-center gap-3">
        <Text className="text-sm text-slate-500">
          {state.sprites.length} sprite{state.sprites.length === 1 ? '' : 's'}
        </Text>

        <Pressable
          onPress={addSprite}
          accessibilityLabel="Add sprite"
          className="rounded-lg bg-violet-600 px-3 py-2"
        >
          <Text className="select-none font-semibold text-white">+ Sprite</Text>
        </Pressable>
      </View>
    </View>
  );
}
