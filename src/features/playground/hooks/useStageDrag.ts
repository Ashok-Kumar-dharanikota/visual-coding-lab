import { useMemo, useRef } from "react";
import { PanResponder } from "react-native";
import { STAGE } from "../simulation/constants.ts";
import {
  boundPosition,
  stagePoint,
  type Position,
} from "../simulation/stagePosition.ts";
import type { SpriteFrame } from "../simulation/types.ts";

interface Options {
  size: { width: number; height: number };
  frames: SpriteFrame[];
  running: boolean;
  placeSprite: (id: string, position: Position) => void;
  selectSprite: (id: string) => void;
}

export function useStageDrag(options: Options) {
  const latestRef = useRef(options);
  latestRef.current = options;

  const dragRef = useRef<{ id: string; offset: Position } | null>(null);

  return useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latestRef.current.running,
        onMoveShouldSetPanResponder: () => !latestRef.current.running,
        onPanResponderGrant: (evt) => {
          const { size, frames, running } = latestRef.current;
          if (running || size.width <= 0 || size.height <= 0) return;

          const svgX = (evt.nativeEvent.locationX / size.width) * STAGE.width;
          const svgY = (evt.nativeEvent.locationY / size.height) * STAGE.height;
          const point = stagePoint({ x: svgX, y: svgY });

          const hitRadius = STAGE.radius + 14;
          for (let i = frames.length - 1; i >= 0; i--) {
            const candidate = frames[i];
            const dist = Math.hypot(
              point.x - candidate.x,
              point.y - candidate.y,
            );
            if (dist <= hitRadius) {
              dragRef.current = {
                id: candidate.id,
                offset: {
                  x: candidate.x - point.x,
                  y: candidate.y - point.y,
                },
              };
              latestRef.current.selectSprite(candidate.id);
              return;
            }
          }
          dragRef.current = null;
        },
        onPanResponderMove: (evt) => {
          const active = dragRef.current;
          const { size, running } = latestRef.current;
          if (!active || running || size.width <= 0 || size.height <= 0) return;

          const svgX = (evt.nativeEvent.locationX / size.width) * STAGE.width;
          const svgY = (evt.nativeEvent.locationY / size.height) * STAGE.height;
          const point = stagePoint({ x: svgX, y: svgY });
          latestRef.current.placeSprite(
            active.id,
            boundPosition({
              x: point.x + active.offset.x,
              y: point.y + active.offset.y,
            }),
          );
        },
        onPanResponderRelease: () => {
          dragRef.current = null;
        },
        onPanResponderTerminate: () => {
          dragRef.current = null;
        },
      }),
    [],
  );
}
