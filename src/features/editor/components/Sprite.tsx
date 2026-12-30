import { useMemo } from 'react';
import { Platform, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import type { SpriteBubble } from '../logic/animation';
import {
  SPRITE_LOGICAL_SIZE,
  screenDeltaToLogicalDelta,
} from '../logic/coordinates';

interface SpriteViewProps {
  name: string;
  emoji: string;
  logicalX: number;
  logicalY: number;
  screenX: number;
  screenY: number;
  direction: number;
  scale: number;
  isActive: boolean;
  isColliding: boolean;
  isDraggable: boolean;
  bubble: SpriteBubble | null;
  onPress: () => void;
  onDragEnd: (nextLogicalX: number, nextLogicalY: number) => void;
}

export function SpriteView({
  name,
  emoji,
  logicalX,
  logicalY,
  screenX,
  screenY,
  direction,
  scale,
  isActive,
  isColliding,
  isDraggable,
  bubble,
  onPress,
  onDragEnd,
}: SpriteViewProps) {
  const size = Math.max(36, SPRITE_LOGICAL_SIZE * scale);
  const half = size / 2;

  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);

  const gesture = useMemo(() => {
    const startX = logicalX;
    const startY = logicalY;
    const currentScale = scale;

    const panGesture = Gesture.Pan()
      .runOnJS(true)
      .enabled(isDraggable)
      .minDistance(Platform.OS === 'web' ? 4 : 6)
      .onStart(() => {
        onPress();
        dragX.set(0);
        dragY.set(0);
      })
      .onUpdate((event) => {
        dragX.set(event.translationX);
        dragY.set(event.translationY);
      })
      .onEnd((event) => {
        const delta = screenDeltaToLogicalDelta(
          event.translationX,
          event.translationY,
          currentScale
        );
        onDragEnd(startX + delta.x, startY + delta.y);
      })
      .onFinalize(() => {
        dragX.set(0);
        dragY.set(0);
      });

    const tapGesture = Gesture.Tap()
      .runOnJS(true)
      .onEnd(() => {
        onPress();
      });

    return Gesture.Race(panGesture, tapGesture);
  }, [dragX, dragY, isDraggable, logicalX, logicalY, onDragEnd, onPress, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dragX.get() }, { translateY: dragY.get() }],
  }));

  // Flip horizontally when heading left so characters stay upright instead
  // of rendering upside down at -90°.
  const facingLeft = direction < 0;
  const emojiTransform = facingLeft
    ? [{ scaleX: -1 }, { rotate: `${-(direction + 90)}deg` }]
    : [{ rotate: `${direction - 90}deg` }];

  const headingRad = ((90 - direction) * Math.PI) / 180;
  const dotRadius = half - 2;
  const dotX = Math.cos(headingRad) * dotRadius;
  const dotY = -Math.sin(headingRad) * dotRadius;

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Select or drag sprite ${name}`}
        style={[
          {
            position: 'absolute',
            left: screenX - half,
            top: screenY - half,
            width: size,
            height: size,
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: isActive ? 20 : 10,
          },
          Platform.OS === 'web'
            ? { userSelect: 'none', cursor: isDraggable ? 'grab' : 'pointer' }
            : undefined,
          animatedStyle,
        ]}
      >
        {bubble && bubble.message.length > 0 && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: size + 6,
              maxWidth: 160,
            }}
            className={`rounded-xl border px-2.5 py-1 shadow-sm ${
              bubble.kind === 'think'
                ? 'border-dashed border-sky-400 bg-white/95'
                : 'border-slate-300 bg-white'
            }`}
          >
            <Text className="text-center text-xs font-medium text-slate-800">
              {bubble.kind === 'think' ? `💭 ${bubble.message}` : bubble.message}
            </Text>
          </View>
        )}

        <View
          className={`h-full w-full items-center justify-center rounded-xl ${
            isColliding
              ? 'border-2 border-amber-500 bg-amber-100/90'
              : isActive
                ? 'border-2 border-violet-500 bg-violet-100/80'
                : 'border-2 border-transparent bg-white/60'
          }`}
        >
          <Text
            style={{
              fontSize: Math.max(22, size * 0.62),
              transform: emojiTransform,
            }}
            className="select-none"
          >
            {emoji}
          </Text>

          {/* Subtle heading indicator dot */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: isColliding ? '#F59E0B' : '#7C3AED',
              transform: [{ translateX: dotX }, { translateY: dotY }],
            }}
          />
        </View>
      </Animated.View>
    </GestureDetector>
  );
}
