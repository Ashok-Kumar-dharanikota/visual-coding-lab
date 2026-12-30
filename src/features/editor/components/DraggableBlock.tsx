import { useMemo, type ReactNode } from 'react';

import { Platform } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { useBlockDrag, type BlockDragPayload } from '../hooks/use-block-drag';

interface DraggableBlockProps {
  payload: BlockDragPayload;
  children: ReactNode;
}

export function DraggableBlock({ payload, children }: DraggableBlockProps) {
  const { activeDrag, createDragGesture } = useBlockDrag();

  const payloadKey = payload.key;
  const payloadKind = payload.kind;
  const payloadCategory = payload.category;
  const payloadLabel = payload.label;
  const payloadBlockType =
    payload.kind === 'palette' ? payload.blockType : undefined;
  const payloadBlockId =
    payload.kind === 'program' ? payload.blockId : undefined;

  const gesture = useMemo(() => {
    const stablePayload: BlockDragPayload =
      payloadKind === 'palette'
        ? {
            kind: 'palette',
            key: payloadKey,
            blockType: payloadBlockType!,
            category: payloadCategory,
            label: payloadLabel,
          }
        : {
            kind: 'program',
            key: payloadKey,
            blockId: payloadBlockId!,
            category: payloadCategory,
            label: payloadLabel,
          };

    return createDragGesture(stablePayload);
  }, [
    createDragGesture,
    payloadBlockId,
    payloadBlockType,
    payloadCategory,
    payloadKey,
    payloadKind,
    payloadLabel,
  ]);

  const isDragging = activeDrag?.key === payload.key;

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          { opacity: isDragging ? 0.4 : 1 },
          Platform.OS === 'web' ? { userSelect: 'none' } : undefined,
        ]}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
