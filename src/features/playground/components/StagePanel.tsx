import type { Position } from "../simulation/stagePosition.ts";
import type { SpriteFrame } from "../simulation/types.ts";
import type { Sprite } from "@/features/project/sprites";
import { SpriteList } from "./SpriteList.tsx";
import { StageCanvas } from "./StageCanvas.tsx";
import { Pressable, Text, View } from "@/shared/tw";

type Props = {
  sprites: Sprite[];
  frames: SpriteFrame[];
  selected: Sprite;
  ready: boolean;
  running: boolean;
  status: string;
  error: string;
  swaps: number;
  placeSprite: (id: string, position: Position) => void;
  play: () => void;
  stop: () => void;
  reset: () => void;
  addSprite: () => void;
  select: (sprite: Sprite) => void;
};

export function StagePanel({
  sprites,
  frames,
  selected,
  ready,
  running,
  status,
  error,
  swaps,
  play,
  stop,
  reset,
  addSprite,
  select,
  placeSprite,
}: Props) {
  const pose = frames.find((frame) => frame.id === selected.id);

  function selectSpriteById(id: string) {
    const sprite = sprites.find((item) => item.id === id);
    if (sprite) select(sprite);
  }

  return (
    <View className="rounded-2xl border border-lab-panel bg-white p-4">
      <View className="mb-3 flex-row items-center justify-between gap-2">
        <View>
          <Text className="mb-0.5 text-[11px] font-bold tracking-widest text-lab-muted">
            02 / PLAYGROUND
          </Text>
          <Text className="text-xl font-bold text-lab-ink">Stage</Text>
        </View>
        <View className="rounded-full bg-lab-badge px-3 py-1.5">
          <Text className="text-xs font-semibold text-lab-forest">
            {swaps} {swaps === 1 ? "swap" : "swaps"}
          </Text>
        </View>
      </View>

      <StageCanvas
        sprites={sprites}
        selectedId={selected.id}
        frames={frames}
        running={running}
        placeSprite={placeSprite}
        selectSprite={selectSpriteById}
      />

      <Text className="mt-2 text-xs text-lab-secondary">
        Drag sprites before Play to set their starting positions.
      </Text>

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

      <Text className="mt-2.5 text-sm font-semibold text-[#285950]">
        {status}
      </Text>

      {error ? (
        <Text className="mt-1.5 text-sm font-medium text-[#8b2a23]">
          {error}
        </Text>
      ) : null}

      <SpriteList
        sprites={sprites}
        selected={selected}
        pose={pose}
        running={running}
        addSprite={addSprite}
        select={select}
      />
    </View>
  );
}
