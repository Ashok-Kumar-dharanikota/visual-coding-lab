import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type PropsWithChildren,
} from 'react';

import { Platform, Text, View } from 'react-native';

import { Gesture } from 'react-native-gesture-handler';

import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import {
  canMoveBlockToParent,
  type BlockDropTarget,
} from '../model/block-operations';
import type { Block, BlockCategory } from '../model/types';

import { useEditor } from './use-editor';

interface LayoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type BlockDragPayload =
  | {
      kind: 'palette';
      key: string;
      blockType: Block['type'];
      category: BlockCategory;
      label: string;
    }
  | {
      kind: 'program';
      key: string;
      blockId: string;
      category: BlockCategory;
      label: string;
    };

interface DropZone {
  parentId: string | null;
  rect: LayoutRect;
}

interface BlockBounds {
  blockId: string;
  parentId: string | null;
  rect: LayoutRect;
}

type Measure = () => void;

const CATEGORY_PREVIEW_COLORS: Record<BlockCategory, string> = {
  motion: '#7C3AED',
  looks: '#C026D3',
  control: '#F59E0B',
};

const DRAG_CLICK_GUARD_MS = 180;
const EMPTY_PROGRAM: Block[] = [];

function isPointInsideRect(x: number, y: number, rect: LayoutRect): boolean {
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    x >= rect.x &&
    x <= rect.x + rect.width &&
    y >= rect.y &&
    y <= rect.y + rect.height
  );
}

function isSameDropTarget(
  a: BlockDropTarget | null,
  b: BlockDropTarget | null
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.parentId === b.parentId && a.index === b.index;
}

interface BlockDragContextValue {
  activeDrag: BlockDragPayload | null;
  activeDropTarget: BlockDropTarget | null;

  createDragGesture: (
    payload: BlockDragPayload
  ) => ReturnType<typeof Gesture.Pan>;

  wasJustDragging: () => boolean;

  registerDropZone: (parentId: string | null, measure: Measure) => void;
  updateDropZone: (parentId: string | null, rect: LayoutRect) => void;
  unregisterDropZone: (parentId: string | null) => void;

  registerBlockBounds: (blockId: string, measure: Measure) => void;
  updateBlockBounds: (
    blockId: string,
    parentId: string | null,
    rect: LayoutRect
  ) => void;
  unregisterBlockBounds: (blockId: string) => void;

  refreshDropMeasurements: () => void;
}

const BlockDragContext = createContext<BlockDragContextValue | null>(null);

function getZoneKey(parentId: string | null) {
  return parentId ?? '__root__';
}

export function BlockDragProvider({ children }: PropsWithChildren) {
  const { activeSprite, insertBlock, moveBlock } = useEditor();

  const [activeDrag, setActiveDrag] = useState<BlockDragPayload | null>(null);
  const [activeDropTarget, setActiveDropTarget] =
    useState<BlockDropTarget | null>(null);

  // Keep layout measurements outside React state to avoid re-renders on layout.
  const dropZonesRef = useRef(new Map<string, DropZone>());
  const blockBoundsRef = useRef(new Map<string, BlockBounds>());
  const dropZoneMeasurersRef = useRef(new Map<string, Measure>());
  const blockMeasurersRef = useRef(new Map<string, Measure>());

  const activeDropTargetRef = useRef<BlockDropTarget | null>(null);
  const lastDragEndedAtRef = useRef(0);
  const isDragActiveRef = useRef(false);

  const rootRef = useRef<ComponentRef<typeof View>>(null);

  const rootX = useSharedValue(0);
  const rootY = useSharedValue(0);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);

  const program = activeSprite?.program ?? EMPTY_PROGRAM;

  const editorRef = useRef({
    insertBlock,
    moveBlock,
    program,
  });

  useEffect(() => {
    editorRef.current = {
      insertBlock,
      moveBlock,
      program,
    };
  }, [insertBlock, moveBlock, program]);

  const measureRoot = useCallback(() => {
    rootRef.current?.measureInWindow((x, y) => {
      rootX.value = x;
      rootY.value = y;
    });
  }, [rootX, rootY]);

  const registerDropZone = useCallback(
    (parentId: string | null, measure: Measure) => {
      dropZoneMeasurersRef.current.set(getZoneKey(parentId), measure);
    },
    []
  );

  const updateDropZone = useCallback(
    (parentId: string | null, rect: LayoutRect) => {
      dropZonesRef.current.set(getZoneKey(parentId), { parentId, rect });
    },
    []
  );

  const unregisterDropZone = useCallback((parentId: string | null) => {
    const key = getZoneKey(parentId);
    dropZoneMeasurersRef.current.delete(key);
    dropZonesRef.current.delete(key);
  }, []);

  const registerBlockBounds = useCallback(
    (blockId: string, measure: Measure) => {
      blockMeasurersRef.current.set(blockId, measure);
    },
    []
  );

  const updateBlockBounds = useCallback(
    (blockId: string, parentId: string | null, rect: LayoutRect) => {
      blockBoundsRef.current.set(blockId, {
        blockId,
        parentId,
        rect,
      });
    },
    []
  );

  const unregisterBlockBounds = useCallback((blockId: string) => {
    blockMeasurersRef.current.delete(blockId);
    blockBoundsRef.current.delete(blockId);
  }, []);

  const refreshDropMeasurements = useCallback(() => {
    measureRoot();
    dropZoneMeasurersRef.current.forEach((measure) => measure());
    blockMeasurersRef.current.forEach((measure) => measure());
  }, [measureRoot]);

  // Keep window-relative measurements accurate when the browser window resizes.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }

    const handleResize = () => {
      refreshDropMeasurements();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [refreshDropMeasurements]);

  const wasJustDragging = useCallback(() => {
    return (
      isDragActiveRef.current ||
      Date.now() - lastDragEndedAtRef.current < DRAG_CLICK_GUARD_MS
    );
  }, []);

  const setDropTargetIfChanged = useCallback(
    (nextTarget: BlockDropTarget | null) => {
      if (isSameDropTarget(activeDropTargetRef.current, nextTarget)) {
        return;
      }

      activeDropTargetRef.current = nextTarget;
      setActiveDropTarget(nextTarget);
    },
    []
  );

  // Find the most specific valid drop zone containing the pointer.
  const resolveDropTarget = useCallback(
    (
      payload: BlockDragPayload,
      x: number,
      y: number
    ): BlockDropTarget | null => {
      const rootZone = dropZonesRef.current.get(getZoneKey(null));

      // Ignore drops outside the visible root workspace viewport so
      // scrolled-away nested Repeat zones never intercept a drop.
      if (!rootZone || !isPointInsideRect(x, y, rootZone.rect)) {
        return null;
      }

      const currentProgram = editorRef.current.program;

      const matchingZones = [...dropZonesRef.current.values()]
        .filter(({ parentId, rect }) => {
          if (!isPointInsideRect(x, y, rect)) {
            return false;
          }

          if (payload.kind === 'program') {
            return canMoveBlockToParent(
              currentProgram,
              payload.blockId,
              parentId
            );
          }

          return true;
        })
        .sort(
          (a, b) =>
            a.rect.width * a.rect.height - b.rect.width * b.rect.height
        );

      const selectedZone = matchingZones[0];

      if (!selectedZone) {
        return null;
      }

      const siblings = [...blockBoundsRef.current.values()]
        .filter((item) => item.parentId === selectedZone.parentId)
        .sort((a, b) => a.rect.y - b.rect.y);

      const index = siblings.findIndex(
        ({ rect }) => y < rect.y + rect.height / 2
      );

      return {
        parentId: selectedZone.parentId,
        index: index === -1 ? siblings.length : index,
      };
    },
    []
  );

  const commitDrop = useCallback(
    (payload: BlockDragPayload, x: number, y: number) => {
      const target = resolveDropTarget(payload, x, y);

      if (!target) {
        return;
      }

      if (payload.kind === 'palette') {
        editorRef.current.insertBlock(payload.blockType, target);
      } else {
        editorRef.current.moveBlock(payload.blockId, target);
      }
    },
    [resolveDropTarget]
  );

  // One gesture factory is shared by palette and workspace blocks.
  const createDragGesture = useCallback(
    (payload: BlockDragPayload) => {
      const pan = Gesture.Pan().runOnJS(true);

      if (Platform.OS === 'web') {
        // Mouse: start dragging after a small movement so clicks still work.
        pan.minDistance(4);
      } else {
        // Touch: long press distinguishes dragging from scrolling.
        pan.activateAfterLongPress(180);
      }

      return pan
        .onStart((event) => {
          isDragActiveRef.current = true;
          refreshDropMeasurements();
          setActiveDrag(payload);

          dragX.value = event.absoluteX - rootX.value;
          dragY.value = event.absoluteY - rootY.value;

          setDropTargetIfChanged(
            resolveDropTarget(payload, event.absoluteX, event.absoluteY)
          );
        })
        .onUpdate((event) => {
          dragX.value = event.absoluteX - rootX.value;
          dragY.value = event.absoluteY - rootY.value;

          setDropTargetIfChanged(
            resolveDropTarget(payload, event.absoluteX, event.absoluteY)
          );
        })
        .onEnd((event) => {
          commitDrop(payload, event.absoluteX, event.absoluteY);
        })
        .onFinalize(() => {
          if (isDragActiveRef.current) {
            lastDragEndedAtRef.current = Date.now();
          }
          isDragActiveRef.current = false;
          setActiveDrag(null);
          setDropTargetIfChanged(null);
        });
    },
    [
      commitDrop,
      dragX,
      dragY,
      refreshDropMeasurements,
      resolveDropTarget,
      rootX,
      rootY,
      setDropTargetIfChanged,
    ]
  );

  const previewStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: dragX.value + 12 },
      { translateY: dragY.value + 12 },
    ],
  }));

  const contextValue = useMemo(
    () => ({
      activeDrag,
      activeDropTarget,
      createDragGesture,
      wasJustDragging,
      registerDropZone,
      updateDropZone,
      unregisterDropZone,
      registerBlockBounds,
      updateBlockBounds,
      unregisterBlockBounds,
      refreshDropMeasurements,
    }),
    [
      activeDrag,
      activeDropTarget,
      createDragGesture,
      wasJustDragging,
      registerDropZone,
      updateDropZone,
      unregisterDropZone,
      registerBlockBounds,
      updateBlockBounds,
      unregisterBlockBounds,
      refreshDropMeasurements,
    ]
  );

  return (
    <BlockDragContext.Provider value={contextValue}>
      <View ref={rootRef} onLayout={measureRoot} style={{ flex: 1 }}>
        {children}

        {activeDrag && (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                zIndex: 9999,
              },
              previewStyle,
            ]}
          >
            <View
              style={{
                backgroundColor: CATEGORY_PREVIEW_COLORS[activeDrag.category],
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 10,
                opacity: 0.95,
              }}
            >
              <Text
                style={{
                  color: '#FFFFFF',
                  fontWeight: '600',
                  fontSize: 13,
                }}
              >
                {activeDrag.label}
              </Text>
            </View>
          </Animated.View>
        )}
      </View>
    </BlockDragContext.Provider>
  );
}

export function useBlockDrag() {
  const context = useContext(BlockDragContext);

  if (!context) {
    throw new Error('useBlockDrag must be used inside BlockDragProvider');
  }

  return context;
}

// Measures the main workspace or a Repeat child area.
export function useBlockDropZone(parentId: string | null) {
  const { registerDropZone, updateDropZone, unregisterDropZone } =
    useBlockDrag();

  const ref = useRef<ComponentRef<typeof View>>(null);

  const measure = useCallback(() => {
    ref.current?.measureInWindow((x, y, width, height) => {
      updateDropZone(parentId, { x, y, width, height });
    });
  }, [parentId, updateDropZone]);

  useEffect(() => {
    registerDropZone(parentId, measure);
    measure();

    return () => unregisterDropZone(parentId);
  }, [parentId, measure, registerDropZone, unregisterDropZone]);

  return {
    ref,
    onLayout: measure,
  };
}

// Measures an individual block for insertion ordering.
export function useBlockItemBounds(
  blockId: string,
  parentId: string | null
) {
  const { registerBlockBounds, updateBlockBounds, unregisterBlockBounds } =
    useBlockDrag();

  const ref = useRef<ComponentRef<typeof View>>(null);

  const measure = useCallback(() => {
    ref.current?.measureInWindow((x, y, width, height) => {
      updateBlockBounds(blockId, parentId, { x, y, width, height });
    });
  }, [blockId, parentId, updateBlockBounds]);

  useEffect(() => {
    registerBlockBounds(blockId, measure);
    measure();

    return () => unregisterBlockBounds(blockId);
  }, [blockId, measure, registerBlockBounds, unregisterBlockBounds]);

  return {
    ref,
    onLayout: measure,
  };
}
