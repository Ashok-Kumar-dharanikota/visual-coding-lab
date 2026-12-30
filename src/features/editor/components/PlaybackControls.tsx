import { Pressable, Text, View } from 'react-native';

interface PlaybackControlsProps {
  isPlaying: boolean;
  hasProgram: boolean;
  canReset: boolean;
  onPlay: () => void;
  onStop: () => void;
  onReset: () => void;
}

export function PlaybackControls({
  isPlaying,
  hasProgram,
  canReset,
  onPlay,
  onStop,
  onReset,
}: PlaybackControlsProps) {
  return (
    <View className="flex-row items-center gap-2">
      <Pressable
        onPress={onPlay}
        disabled={isPlaying || !hasProgram}
        accessibilityLabel="Play animation"
        className={`rounded-lg px-3 py-1.5 ${
          isPlaying || !hasProgram ? 'bg-emerald-300' : 'bg-emerald-600'
        }`}
      >
        <Text className="select-none text-xs font-bold text-white">
          ▶ Play
        </Text>
      </Pressable>

      <Pressable
        onPress={onStop}
        disabled={!isPlaying}
        accessibilityLabel="Stop animation"
        className={`rounded-lg px-3 py-1.5 ${
          !isPlaying ? 'bg-rose-200' : 'bg-rose-600'
        }`}
      >
        <Text className="select-none text-xs font-bold text-white">
          ■ Stop
        </Text>
      </Pressable>

      <Pressable
        onPress={onReset}
        disabled={!canReset && !isPlaying}
        accessibilityLabel="Reset stage"
        className={`rounded-lg px-3 py-1.5 ${
          !canReset && !isPlaying ? 'bg-slate-200' : 'bg-slate-700'
        }`}
      >
        <Text
          className={`select-none text-xs font-bold ${
            !canReset && !isPlaying ? 'text-slate-400' : 'text-white'
          }`}
        >
          ↺ Reset
        </Text>
      </Pressable>
    </View>
  );
}
