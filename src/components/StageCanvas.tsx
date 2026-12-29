import React, { useMemo, useRef, useState } from "react";
import { PanResponder, type LayoutChangeEvent } from "react-native";
import Svg, {
  Circle,
  Defs,
  G,
  Path,
  Pattern,
  Rect,
  Text as SvgText,
} from "react-native-svg";
import { STAGE } from "../domain/playback/constants.ts";
import {
  boundPosition,
  stagePoint,
  type Position,
} from "../domain/playback/stagePosition.ts";
import type { SpriteFrame } from "../domain/playback/types.ts";
import type { Sprite } from "../project/sprites.ts";
import { Text, View } from "@/tw";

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

  const latestRef = useRef({
    size,
    frames,
    running,
    placeSprite,
    selectSprite,
  });
  latestRef.current = { size, frames, running, placeSprite, selectSprite };

  const dragRef = useRef<{ id: string; offset: Position } | null>(null);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latestRef.current.running,
        onMoveShouldSetPanResponder: () => !latestRef.current.running,
        onPanResponderGrant: (evt) => {
          const { size: s, frames: currentFrames, running: isRunning } =
            latestRef.current;
          if (isRunning || s.width <= 0 || s.height <= 0) return;

          const svgX = (evt.nativeEvent.locationX / s.width) * STAGE.width;
          const svgY = (evt.nativeEvent.locationY / s.height) * STAGE.height;
          const point = stagePoint({ x: svgX, y: svgY });

          // Pick topmost sprite within generous touch target radius.
          const hitRadius = STAGE.radius + 14;
          for (let i = currentFrames.length - 1; i >= 0; i--) {
            const candidate = currentFrames[i];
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
          const { size: s, running: isRunning } = latestRef.current;
          if (!active || isRunning || s.width <= 0 || s.height <= 0) return;

          const svgX = (evt.nativeEvent.locationX / s.width) * STAGE.width;
          const svgY = (evt.nativeEvent.locationY / s.height) * STAGE.height;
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

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSize({ width, height });
    }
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
        <Defs>
          <Pattern
            id="stage-grid"
            width={24}
            height={24}
            patternUnits="userSpaceOnUse"
          >
            <Path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="#dce8ec"
              strokeWidth={1}
            />
          </Pattern>
        </Defs>
        <Rect width={STAGE.width} height={STAGE.height} fill="#f3f9f8" />
        <Rect
          width={STAGE.width}
          height={STAGE.height}
          fill="url(#stage-grid)"
        />
        <Path
          d={`M${STAGE.width / 2} 0V${STAGE.height} M0 ${STAGE.height / 2}H${STAGE.width}`}
          fill="none"
          stroke="#9cb7bc"
          strokeDasharray="4 4"
        />
        <SvgText x={466} y={174} fill="#54727a" fontSize={11}>
          x
        </SvgText>
        <SvgText x={247} y={15} fill="#54727a" fontSize={11}>
          y
        </SvgText>

        {frames.map((frame) => {
          const sprite = sprites.find((item) => item.id === frame.id);
          if (!sprite) return null;
          const x = STAGE.width / 2 + frame.x;
          const y = STAGE.height / 2 - frame.y;
          const heading = frame.travelHeading ?? frame.heading;
          const selected = selectedId === frame.id;

          return (
            <G key={frame.id} x={x} y={y}>
              {selected && (
                <Circle
                  r={22}
                  stroke={sprite.color}
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                  fill="none"
                />
              )}
              <G rotation={heading}>
                <Circle
                  r={STAGE.radius}
                  fill={sprite.color}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
                <Path d="M0 -10L8 6L0 3L-8 6Z" fill="#ffffff" />
              </G>
              <SvgText
                y={33}
                textAnchor="middle"
                fill="#28434c"
                fontSize={12}
                fontWeight="700"
              >
                {sprite.name}
              </SvgText>
            </G>
          );
        })}
      </Svg>

      {/* Speech & thought bubbles rendered as native overlays */}
      {frames.map((frame) => {
        if (!frame.bubble) return null;
        const leftPct = Math.min(
          76,
          Math.max(24, 50 + (frame.x / STAGE.width) * 100),
        );
        const bottomPct = Math.min(
          86,
          Math.max(22, 50 + (frame.y / STAGE.height) * 100 + 8),
        );
        const isThink = frame.bubble.kind === "think";

        return (
          <View
            key={`bubble-${frame.id}`}
            pointerEvents="none"
            className={
              isThink
                ? "absolute z-10 max-w-[46%] rounded-2xl border border-dashed border-lab-bubble-border bg-white px-2.5 py-1.5"
                : "absolute z-10 max-w-[46%] rounded-xl border border-lab-bubble-border bg-white px-2.5 py-1.5"
            }
            style={{
              left: `${leftPct}%`,
              bottom: `${bottomPct}%`,
              transform: [{ translateX: -52 }],
              shadowColor: "#263b48",
              shadowOpacity: 0.12,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
              elevation: 3,
            }}
          >
            <Text className="text-xs font-medium text-lab-bubble-text">
              {frame.bubble.text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
