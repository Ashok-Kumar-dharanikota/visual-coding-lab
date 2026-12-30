import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { useEditor } from '../hooks/use-editor';
import type { SpriteRuntime } from '../logic/animation';
import { getStageScale, logicalToScreen } from '../logic/coordinates';

import { PlaybackControls } from './PlaybackControls';
import { SpriteView } from './Sprite';

const SPRITE_EMOJIS = ['🐱', '🤖', '🦊', '🐼', '🐸', '🚀'];

function getSpriteEmoji(index: number): string {
  return SPRITE_EMOJIS[index % SPRITE_EMOJIS.length];
}

interface StageProps {
  runtimes: Record<string, SpriteRuntime> | null;
  collidedIds: string[];
  collisionCount: number;
  isPlaying: boolean;
  hasProgram: boolean;
  canReset: boolean;
  onPlay: () => void;
  onStop: () => void;
  onReset: () => void;
}

export function Stage({
  runtimes,
  collidedIds,
  collisionCount,
  isPlaying,
  hasProgram,
  canReset,
  onPlay,
  onStop,
  onReset,
}: StageProps) {
  const { state, selectSprite, moveSprite } = useEditor();
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setCanvasSize((prev) =>
      prev.width === width && prev.height === height ? prev : { width, height }
    );
  };

  const scale = getStageScale(canvasSize.width, canvasSize.height);
  const activeSprite = state.sprites.find(
    (sprite) => sprite.id === state.activeSpriteId
  );
  const activeRuntime = activeSprite ? runtimes?.[activeSprite.id] : undefined;
  const displayX = Math.round(activeRuntime?.x ?? activeSprite?.x ?? 0);
  const displayY = Math.round(activeRuntime?.y ?? activeSprite?.y ?? 0);
  const displayDir = Math.round(
    activeRuntime?.direction ?? activeSprite?.direction ?? 90
  );

  // Allow dragging sprites before playback starts (or after reset).
  const canDragSprites = !isPlaying && runtimes === null;

  return (
    <View className="flex-1 rounded-2xl border border-slate-200 bg-white p-3">
      <View className="mb-2 flex-row items-center justify-between gap-2">
        <Text className="text-base font-bold text-slate-900">Stage</Text>

        <PlaybackControls
          isPlaying={isPlaying}
          hasProgram={hasProgram}
          canReset={canReset}
          onPlay={onPlay}
          onStop={onStop}
          onReset={onReset}
        />
      </View>

      {/* Logical coordinate canvas */}
      <View
        onLayout={handleLayout}
        className="relative flex-1 overflow-hidden rounded-xl border border-sky-200 bg-sky-50"
      >
        {/* Subtle center crosshair axes */}
        <View
          pointerEvents="none"
          className="absolute bottom-0 left-1/2 top-0 w-px bg-sky-200/70"
        />
        <View
          pointerEvents="none"
          className="absolute left-0 right-0 top-1/2 h-px bg-sky-200/70"
        />

        {collidedIds.length > 0 && (
          <View
            pointerEvents="none"
            className="absolute left-2 top-2 z-30 rounded-full bg-amber-500 px-2.5 py-0.5"
          >
            <Text className="text-[11px] font-bold text-white">
              Collision! Animations swapped
            </Text>
          </View>
        )}

        {canvasSize.width > 0 &&
          canvasSize.height > 0 &&
          state.sprites.map((sprite, index) => {
            const runtime = runtimes?.[sprite.id];
            const x = runtime?.x ?? sprite.x;
            const y = runtime?.y ?? sprite.y;
            const direction = runtime?.direction ?? sprite.direction;
            const bubble = runtime?.bubble ?? null;
            const pos = logicalToScreen(
              x,
              y,
              canvasSize.width,
              canvasSize.height
            );

            return (
              <SpriteView
                key={sprite.id}
                name={sprite.name}
                emoji={getSpriteEmoji(index)}
                logicalX={x}
                logicalY={y}
                screenX={pos.x}
                screenY={pos.y}
                direction={direction}
                scale={scale}
                isActive={state.activeSpriteId === sprite.id}
                isColliding={collidedIds.includes(sprite.id)}
                isDraggable={canDragSprites}
                bubble={bubble}
                onPress={() => selectSprite(sprite.id)}
                onDragEnd={(nextX, nextY) =>
                  moveSprite(sprite.id, nextX, nextY)
                }
              />
            );
          })}
      </View>

      {/* Sprite selector & coordinates footer */}
      <View className="mt-2 flex-row items-center justify-between gap-2">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-1"
        >
          <View className="flex-row gap-1.5">
            {state.sprites.map((sprite, index) => (
              <Pressable
                key={sprite.id}
                onPress={() => selectSprite(sprite.id)}
                className={`flex-row items-center gap-1 rounded-lg px-2 py-1 ${
                  state.activeSpriteId === sprite.id
                    ? 'bg-violet-100'
                    : 'bg-slate-100'
                }`}
              >
                <Text className="text-sm">{getSpriteEmoji(index)}</Text>
                <Text className="text-xs font-medium text-slate-800">
                  {sprite.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <View className="items-end">
          <Text className="text-[11px] font-medium text-slate-500">
            x:{displayX} y:{displayY} {displayDir}°
          </Text>
          {collisionCount > 0 && (
            <Text className="text-[10px] font-semibold text-amber-600">
              {collisionCount} swap{collisionCount === 1 ? '' : 's'}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}
