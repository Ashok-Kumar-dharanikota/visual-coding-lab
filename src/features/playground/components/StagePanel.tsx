import { PanelHeader } from "@/shared/components/PanelHeader";
import type { Sprite } from "@/features/project/sprites";
import { Text, View } from "@/shared/tw";
import type { Position } from "../simulation/stagePosition.ts";
import type { SpriteFrame } from "../simulation/types.ts";
import { PlaybackControls } from "./PlaybackControls.tsx";
import { SpriteList } from "./SpriteList.tsx";
import { StageCanvas } from "./StageCanvas.tsx";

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
      <PanelHeader
        eyebrow="02 / PLAYGROUND"
        title="Stage"
        right={
          <View className="rounded-full bg-lab-badge px-3 py-1.5">
            <Text className="text-xs font-semibold text-lab-forest">
              {swaps} {swaps === 1 ? "swap" : "swaps"}
            </Text>
          </View>
        }
      />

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

      <PlaybackControls
        ready={ready}
        running={running}
        play={play}
        stop={stop}
        reset={reset}
      />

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
