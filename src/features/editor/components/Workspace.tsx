import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';

import {
  useBlockDrag,
  useBlockDropZone,
  useBlockItemBounds,
  type BlockDragPayload,
} from '../hooks/use-block-drag';
import { useEditor } from '../hooks/use-editor';
import { getBlockLabel } from '../model/block-utils';
import type { Block, BlockCategory } from '../model/types';

import { BlockRow } from './Block';
import { DraggableBlock } from './DraggableBlock';

const EMPTY_PROGRAM: Block[] = [];

function getBlockCategory(block: Block): BlockCategory {
  if (block.type === 'repeat') return 'control';
  if (block.type === 'say' || block.type === 'think') return 'looks';
  return 'motion';
}

function getBlockBgClass(block: Block): string {
  const category = getBlockCategory(block);
  if (category === 'control') return 'bg-amber-500';
  if (category === 'looks') return 'bg-fuchsia-600';
  return 'bg-violet-600';
}

function DropIndicator({ light = false }: { light?: boolean }) {
  return (
    <View
      pointerEvents="none"
      className={`h-1 rounded-full ${light ? 'bg-white' : 'bg-violet-500'}`}
    />
  );
}

interface RepeatChildrenZoneProps {
  parentId: string;
  blocks: Block[];
  onUpdate: (blockId: string, updater: (block: Block) => Block) => void;
  onRemove: (blockId: string) => void;
}

function RepeatChildrenZone({
  parentId,
  blocks,
  onUpdate,
  onRemove,
}: RepeatChildrenZoneProps) {
  const { ref, onLayout } = useBlockDropZone(parentId);
  const { activeDropTarget } = useBlockDrag();

  const isTargeted = activeDropTarget?.parentId === parentId;

  return (
    <View
      ref={ref}
      onLayout={onLayout}
      className={`mt-2 min-h-12 gap-2 rounded-lg border border-dashed p-2 ${
        isTargeted
          ? 'border-white bg-amber-600/55'
          : 'border-amber-200/80 bg-amber-600/25'
      }`}
    >
      {blocks.length === 0 ? (
        isTargeted ? (
          <DropIndicator light />
        ) : (
          <Text className="text-center text-xs text-amber-50">
            Drop blocks inside repeat
          </Text>
        )
      ) : (
        <>
          {blocks.map((child, index) => (
            <View key={child.id} className="gap-2">
              {isTargeted && activeDropTarget.index === index && (
                <DropIndicator light />
              )}
              <ProgramBlockItem
                block={child}
                parentId={parentId}
                onUpdate={onUpdate}
                onRemove={onRemove}
              />
            </View>
          ))}
          {isTargeted && activeDropTarget.index === blocks.length && (
            <DropIndicator light />
          )}
        </>
      )}
    </View>
  );
}

interface ProgramBlockItemProps {
  block: Block;
  parentId: string | null;
  onUpdate: (blockId: string, updater: (block: Block) => Block) => void;
  onRemove: (blockId: string) => void;
}

function ProgramBlockItem({
  block,
  parentId,
  onUpdate,
  onRemove,
}: ProgramBlockItemProps) {
  const { ref, onLayout } = useBlockItemBounds(block.id, parentId);
  const { wasJustDragging } = useBlockDrag();
  const label = getBlockLabel(block);

  const payload: BlockDragPayload = {
    kind: 'program',
    key: `program:${block.id}`,
    blockId: block.id,
    category: getBlockCategory(block),
    label,
  };

  return (
    <View ref={ref} onLayout={onLayout}>
      <DraggableBlock payload={payload}>
        <View className={`rounded-xl px-3 py-2.5 ${getBlockBgClass(block)}`}>
          <BlockRow
            block={block}
            onUpdate={onUpdate}
            onRemove={onRemove}
            shouldIgnorePress={wasJustDragging}
          />

          {block.type === 'repeat' && (
            <RepeatChildrenZone
              parentId={block.id}
              blocks={block.children}
              onUpdate={onUpdate}
              onRemove={onRemove}
            />
          )}
        </View>
      </DraggableBlock>
    </View>
  );
}

export function Workspace() {
  const { activeSprite, updateBlock, removeBlock } = useEditor();
  const { activeDrag, activeDropTarget, refreshDropMeasurements } =
    useBlockDrag();
  const { ref, onLayout } = useBlockDropZone(null);

  const program = activeSprite?.program ?? EMPTY_PROGRAM;
  const isRootTargeted = activeDropTarget?.parentId === null;

  // Re-measure sibling blocks and nested Repeat zones after program edits
  // so window-relative coordinates stay accurate after layout shifts.
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      refreshDropMeasurements();
    });

    return () => cancelAnimationFrame(frameId);
  }, [program, refreshDropMeasurements]);

  return (
    <View className="flex-1 rounded-2xl border border-slate-200 bg-white p-4">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-base font-bold text-slate-900">Workspace</Text>
        <Text className="text-xs font-medium text-slate-500">
          {activeSprite ? activeSprite.name : 'No sprite'}
        </Text>
      </View>

      <View
        ref={ref}
        onLayout={onLayout}
        className={`flex-1 rounded-xl border-2 border-dashed p-3 ${
          isRootTargeted
            ? 'border-violet-500 bg-violet-50'
            : 'border-slate-300 bg-slate-50'
        }`}
      >
        {program.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            {isRootTargeted ? (
              <View className="w-full px-4">
                <DropIndicator />
              </View>
            ) : (
              <>
                <Text className="font-medium text-slate-500">
                  Your program will appear here
                </Text>
                <Text className="mt-1 text-xs text-slate-400">
                  Tap or drag blocks from the palette
                </Text>
              </>
            )}
          </View>
        ) : (
          <ScrollView
            scrollEnabled={!activeDrag}
            onScroll={refreshDropMeasurements}
            onContentSizeChange={refreshDropMeasurements}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            <View className="gap-2 pb-6">
              {program.map((block, index) => (
                <View key={block.id} className="gap-2">
                  {isRootTargeted && activeDropTarget.index === index && (
                    <DropIndicator />
                  )}
                  <ProgramBlockItem
                    block={block}
                    parentId={null}
                    onUpdate={updateBlock}
                    onRemove={removeBlock}
                  />
                </View>
              ))}
              {isRootTargeted && activeDropTarget.index === program.length && (
                <DropIndicator />
              )}
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}
