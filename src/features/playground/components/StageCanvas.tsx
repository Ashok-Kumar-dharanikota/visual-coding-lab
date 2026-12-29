import React, { useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import Svg from "react-native-svg";
import type { Sprite } from "@/features/project/sprites";
import { View } from "@/shared/tw";
import { useStageDrag } from "../hooks/useStageDrag.ts";
import { STAGE } from "../simulation/constants.ts";
import type { Position } from "../simulation/stagePosition.ts";
import type { SpriteFrame } from "../simulation/types.ts";
import { SpriteBubble } from "./SpriteBubble.tsx";
import { StageGrid } from "./StageGrid.tsx";
import { StageSpriteNode } from "./StageSpriteNode.tsx";

type Props = {
  sprites: Sprite[];
  selectedId: string;
  frames: SpriteFrame[];
  running: boolean;
  placeSprite: (id: string, position: Position) => void;
  selectSprite: (id: string) => void;
};

export function StageCanvas({
  sprites,
  selectedId,
  frames,
  running,
  placeSprite,
  selectSprite,
}: Props) {
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: STAGE.width,
    height: STAGE.height,
  });

  const panResponder = useStageDrag({
    size,
    frames,
    running,
    placeSprite,
    selectSprite,
  });

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setSize({ width, height });
  }

  return (
    <View
      className="relative w-full overflow-hidden rounded-xl border border-lab-stage-border bg-[#f3f9f8]"
      style={{ aspectRatio: STAGE.width / STAGE.height }}
      onLayout={handleLayout}
      {...panResponder.panHandlers}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}
      >
        <StageGrid />
        {frames.map((frame) => {
          const sprite = sprites.find((item) => item.id === frame.id);
          if (!sprite) return null;
          return (
            <StageSpriteNode
              key={frame.id}
              sprite={sprite}
              frame={frame}
              selected={selectedId === frame.id}
            />
          );
        })}
      </Svg>
      {frames.map((frame) => (
        <SpriteBubble key={`bubble-${frame.id}`} frame={frame} />
      ))}
    </View>
  );
}
