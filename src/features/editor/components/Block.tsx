import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

import { getBlockLabel } from '../model/block-utils';
import type { Block } from '../model/types';

function normalizeNumericInput(raw: string): string {
  // Replace typographic minus/dashes produced by some mobile keyboards or copy/paste.
  return raw.replace(/[\u2212\u2013\u2014]/g, '-');
}

interface NumericPillProps {
  value: number;
  label: string;
  onCommit: (value: number) => void;
  min?: number;
  max?: number;
}

/**
 * Compact numeric field that lets users type negative signs or decimals
 * smoothly before committing the parsed number.
 */
function NumericPill({ value, label, onCommit, min, max }: NumericPillProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const displayed = draft ?? String(value);

  function clamp(num: number): number {
    let next = num;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    return next;
  }

  function commit(raw: string) {
    const normalized = normalizeNumericInput(raw).trim();
    const parsed = Number(normalized);
    if (normalized === '' || !Number.isFinite(parsed)) {
      setDraft(null);
      return;
    }

    setDraft(null);
    onCommit(clamp(parsed));
  }

  return (
    <TextInput
      value={displayed}
      onChangeText={(text) => {
        const normalized = normalizeNumericInput(text);
        setDraft(normalized);
        const trimmed = normalized.trim();
        if (
          trimmed === '' ||
          trimmed === '-' ||
          trimmed === '.' ||
          trimmed === '-.'
        ) {
          return;
        }
        const parsed = Number(trimmed);
        if (Number.isFinite(parsed)) {
          onCommit(clamp(parsed));
        }
      }}
      onBlur={() => {
        if (draft !== null) commit(draft);
      }}
      onSubmitEditing={() => {
        if (draft !== null) commit(draft);
      }}
      keyboardType="numbers-and-punctuation"
      selectTextOnFocus
      accessibilityLabel={label}
      style={Platform.OS === 'web' ? { userSelect: 'text' } : undefined}
      className="min-w-11 rounded-md bg-white/95 px-2 py-0.5 text-center text-xs font-bold text-slate-900"
    />
  );
}

interface TextPillProps {
  value: string;
  label: string;
  onChange: (value: string) => void;
}

function TextPill({ value, label, onChange }: TextPillProps) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      accessibilityLabel={label}
      placeholder="Message"
      placeholderTextColor="#94A3B8"
      style={Platform.OS === 'web' ? { userSelect: 'text' } : undefined}
      className="min-w-16 max-w-28 rounded-md bg-white/95 px-2 py-0.5 text-xs font-semibold text-slate-900"
    />
  );
}

interface BlockRowProps {
  block: Block;
  onUpdate: (blockId: string, updater: (block: Block) => Block) => void;
  onRemove: (blockId: string) => void;
  shouldIgnorePress?: () => boolean;
}

export function BlockRow({
  block,
  onUpdate,
  onRemove,
  shouldIgnorePress,
}: BlockRowProps) {
  const label = getBlockLabel(block);

  function renderFields() {
    switch (block.type) {
      case 'move':
        return (
          <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
            <Text className="select-none text-sm font-semibold text-white">
              Move
            </Text>
            <NumericPill
              value={block.steps}
              label="Move steps"
              onCommit={(steps) =>
                onUpdate(block.id, (b) =>
                  b.type === 'move' ? { ...b, steps } : b
                )
              }
            />
            <Text className="select-none text-sm font-semibold text-white">
              steps
            </Text>
          </View>
        );

      case 'turn':
        return (
          <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
            <Text className="select-none text-sm font-semibold text-white">
              Turn
            </Text>
            <NumericPill
              value={block.degrees}
              label="Turn degrees"
              onCommit={(degrees) =>
                onUpdate(block.id, (b) =>
                  b.type === 'turn' ? { ...b, degrees } : b
                )
              }
            />
            <Text className="select-none text-sm font-semibold text-white">
              degrees
            </Text>
          </View>
        );

      case 'goTo':
        return (
          <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
            <Text className="select-none text-sm font-semibold text-white">
              Go to x:
            </Text>
            <NumericPill
              value={block.x}
              label="Go to X"
              min={-240}
              max={240}
              onCommit={(x) =>
                onUpdate(block.id, (b) => (b.type === 'goTo' ? { ...b, x } : b))
              }
            />
            <Text className="select-none text-sm font-semibold text-white">
              y:
            </Text>
            <NumericPill
              value={block.y}
              label="Go to Y"
              min={-180}
              max={180}
              onCommit={(y) =>
                onUpdate(block.id, (b) => (b.type === 'goTo' ? { ...b, y } : b))
              }
            />
          </View>
        );

      case 'say':
      case 'think':
        return (
          <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
            <Text className="select-none text-sm font-semibold text-white">
              {block.type === 'say' ? 'Say' : 'Think'}
            </Text>
            <TextPill
              value={block.message}
              label={`${block.type} message`}
              onChange={(message) =>
                onUpdate(block.id, (b) =>
                  b.type === block.type ? { ...b, message } : b
                )
              }
            />
            <Text className="select-none text-sm font-semibold text-white">
              for
            </Text>
            <NumericPill
              value={block.seconds}
              label={`${block.type} seconds`}
              min={0}
              max={30}
              onCommit={(seconds) =>
                onUpdate(block.id, (b) =>
                  b.type === block.type ? { ...b, seconds } : b
                )
              }
            />
            <Text className="select-none text-sm font-semibold text-white">
              s
            </Text>
          </View>
        );

      case 'repeat':
        return (
          <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
            <Text className="select-none text-sm font-semibold text-white">
              Repeat
            </Text>
            <NumericPill
              value={block.count}
              label="Repeat count"
              min={1}
              max={100}
              onCommit={(count) =>
                onUpdate(block.id, (b) =>
                  b.type === 'repeat'
                    ? { ...b, count: Math.max(1, Math.trunc(count)) }
                    : b
                )
              }
            />
            <Text className="select-none text-sm font-semibold text-white">
              times
            </Text>
          </View>
        );
    }
  }

  return (
    <View className="flex-row items-center justify-between gap-2">
      {renderFields()}

      <Pressable
        onPress={() => {
          if (shouldIgnorePress?.()) return;
          onRemove(block.id);
        }}
        hitSlop={8}
        accessibilityLabel={`Remove ${label}`}
        className="rounded-md bg-black/20 px-2 py-0.5"
      >
        <Text className="select-none text-xs font-bold text-white">×</Text>
      </Pressable>
    </View>
  );
}
