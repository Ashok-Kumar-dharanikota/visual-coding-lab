import { Pressable, ScrollView, Text, View } from 'react-native';

import { useBlockDrag, type BlockDragPayload } from '../hooks/use-block-drag';
import { useEditor } from '../hooks/use-editor';
import {
  BLOCK_CATEGORIES,
  BLOCK_DEFINITIONS,
} from '../model/block-definitions';

import { DraggableBlock } from './DraggableBlock';

interface BlockPaletteProps {
  compact?: boolean;
}

export function BlockPalette({ compact = false }: BlockPaletteProps) {
  const { state, selectCategory, addBlock } = useEditor();
  const { activeDrag, wasJustDragging } = useBlockDrag();

  const availableBlocks = BLOCK_DEFINITIONS.filter(
    (block) => block.category === state.selectedCategory
  );

  return (
    <View className="flex-1 rounded-2xl border border-slate-200 bg-white p-3">
      <Text className="mb-3 text-base font-bold text-slate-900">Blocks</Text>

      {/* Categories */}
      <View className="mb-3 flex-row gap-2">
        {BLOCK_CATEGORIES.map((category) => (
          <Pressable
            key={category.id}
            onPress={() => selectCategory(category.id)}
            className={`rounded-lg px-3 py-2 ${
              state.selectedCategory === category.id
                ? 'bg-violet-100'
                : 'bg-slate-100'
            }`}
          >
            <Text className="text-xs font-medium text-slate-800">
              {category.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Available blocks */}
      <ScrollView
        horizontal={compact}
        scrollEnabled={!activeDrag}
        showsHorizontalScrollIndicator={false}
      >
        <View className={compact ? 'flex-row gap-2' : 'gap-2'}>
          {availableBlocks.map((block) => {
            const payload: BlockDragPayload = {
              kind: 'palette',
              key: `palette:${block.type}`,
              blockType: block.type,
              category: block.category,
              label: block.label,
            };

            return (
              <DraggableBlock key={block.type} payload={payload}>
                <Pressable
                  onPress={() => {
                    if (wasJustDragging()) return;
                    addBlock(block.type);
                  }}
                  className={`min-w-36 rounded-xl px-3 py-3 ${
                    block.type === 'repeat'
                      ? 'bg-amber-500'
                      : block.category === 'looks'
                        ? 'bg-fuchsia-600'
                        : 'bg-violet-600'
                  }`}
                >
                  <Text className="select-none font-semibold text-white">
                    {block.label}
                  </Text>
                </Pressable>
              </DraggableBlock>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
