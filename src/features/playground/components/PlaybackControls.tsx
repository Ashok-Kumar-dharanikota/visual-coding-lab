import { Pressable, Text, View } from "@/shared/tw";

type Props = {
  ready: boolean;
  running: boolean;
  play: () => void;
  stop: () => void;
  reset: () => void;
};

export function PlaybackControls({ ready, running, play, stop, reset }: Props) {
  return (
    <View className="flex-row flex-wrap gap-2 pt-3">
      <Pressable
        onPress={play}
        disabled={running || !ready}
        className={`rounded-lg border border-lab-play bg-lab-play px-3.5 py-2 active:bg-lab-play-hover ${
          running || !ready ? "opacity-55" : ""
        }`}
      >
        <Text className="text-sm font-semibold text-white">▶ Play</Text>
      </Pressable>

      <Pressable
        onPress={stop}
        disabled={!running}
        className={`rounded-lg border border-lab-button bg-white px-3.5 py-2 active:bg-lab-hover ${
          !running ? "opacity-55" : ""
        }`}
      >
        <Text className="text-sm font-semibold text-lab-control">Stop</Text>
      </Pressable>

      <Pressable
        onPress={reset}
        className="rounded-lg border border-lab-button bg-white px-3.5 py-2 active:bg-lab-hover"
      >
        <Text className="text-sm font-semibold text-lab-control">
          Reset stage
        </Text>
      </Pressable>
    </View>
  );
}
