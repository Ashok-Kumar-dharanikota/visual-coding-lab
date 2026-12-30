import { useSyncExternalStore } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlockDragProvider } from '../hooks/use-block-drag';
import { useEditor } from '../hooks/use-editor';
import { usePlayback } from '../hooks/use-playback';

import { BlockPalette } from './BlockPalette';
import { EditorHeader } from './EditorHeader';
import { Stage } from './Stage';
import { Workspace } from './Workspace';

const emptySubscribe = () => () => {};

export function EditorScreen() {
  const { width } = useWindowDimensions();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const { state } = useEditor();
  const playback = usePlayback(state.sprites);

  const isDesktop = isHydrated && width >= 960;

  const stageElement = (
    <Stage
      runtimes={playback.runtimes}
      collidedIds={playback.collidedIds}
      collisionCount={playback.collisionCount}
      isPlaying={playback.isPlaying}
      hasProgram={playback.hasProgram}
      canReset={playback.canReset}
      onPlay={playback.play}
      onStop={playback.stop}
      onReset={playback.reset}
    />
  );

  return (
    <BlockDragProvider>
      <SafeAreaView className="flex-1 bg-slate-100">
        <EditorHeader />

        {isDesktop ? (
          <View className="flex-1 flex-row gap-3 p-3">
            <View className="w-56">
              <BlockPalette />
            </View>

            <View className="min-w-0 flex-1">
              <Workspace />
            </View>

            <View className="min-w-0 flex-[1.5]">{stageElement}</View>
          </View>
        ) : (
          <View className="flex-1 gap-3 p-3">
            <View className="min-h-64 flex-[1.2]">{stageElement}</View>

            <View className="h-32">
              <BlockPalette compact />
            </View>

            <View className="min-h-0 flex-1">
              <Workspace />
            </View>
          </View>
        )}
      </SafeAreaView>
    </BlockDragProvider>
  );
}
