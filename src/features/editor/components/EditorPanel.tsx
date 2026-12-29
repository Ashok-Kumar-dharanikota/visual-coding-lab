import BlocklyEditor from "./BlocklyEditor.tsx";
import { SpriteSwatch } from "@/shared/components/SpriteSwatch";
import type { Sprite } from "@/features/project/sprites";
import { Text, View } from "@/shared/tw";

type Props = {
  selected: Pick<Sprite, "id" | "name" | "color">;
  initialStateJson: string;
  revision: number;
  running: boolean;
  visible?: boolean;
  compact?: boolean;
  onStateChange: (spriteId: string, stateJson: string) => Promise<void>;
  onReady: () => Promise<void>;
  workspaceHeight?: number;
};

export function EditorPanel({
  selected,
  initialStateJson,
  revision,
  running,
  visible = true,
  compact = false,
  onStateChange,
  onReady,
  workspaceHeight = 460,
}: Props) {
  return (
    <View
      className={
        compact
          ? "rounded-2xl border border-lab-panel bg-white p-2.5"
          : "rounded-2xl border border-lab-panel bg-white p-4"
      }
    >
      <View
        className={
          compact
            ? "mb-2 flex-row items-center justify-between gap-2 px-1"
            : "mb-3 flex-row items-center justify-between gap-2"
        }
      >
        <View>
          <Text className="mb-0.5 text-[11px] font-bold tracking-widest text-lab-muted">
            01 / BLOCKS
          </Text>
          <Text className={compact ? "text-lg font-bold text-lab-ink" : "text-xl font-bold text-lab-ink"}>
            Script workspace
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5 rounded-full bg-lab-badge px-3 py-1.5">
          <SpriteSwatch color={selected.color} />
          <Text className="text-xs font-semibold text-lab-forest">
            {selected.name}
          </Text>
        </View>
      </View>

      {!compact ? (
        <Text className="mb-3 text-xs leading-5 text-lab-secondary">
          Drag blocks from Motion, Looks, or Control. Snap them together to run
          in order.
        </Text>
      ) : null}

      <View
        collapsable={false}
        className="w-full overflow-hidden rounded-xl border border-lab-workspace-border bg-lab-workspace"
        style={{ height: workspaceHeight }}
      >
        <BlocklyEditor
          spriteId={selected.id}
          spriteName={selected.name}
          initialStateJson={initialStateJson}
          revision={revision}
          running={running}
          visible={visible}
          compact={compact}
          workspaceHeight={workspaceHeight}
          onStateChange={onStateChange}
          onReady={onReady}
          dom={{
            scrollEnabled: false,
            contentInsetAdjustmentBehavior: "never",
            style: { width: "100%", height: workspaceHeight },
          }}
        />
      </View>

      {!compact ? (
        <Text className="mt-2.5 text-xs leading-5 text-lab-secondary">
          Stacks run top to bottom. Drop a stack inside Repeat to loop it.
        </Text>
      ) : null}
    </View>
  );
}
