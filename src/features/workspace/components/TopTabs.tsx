import { Pressable, Text, View } from "@/shared/tw";

export type LabTab = "playground" | "blocks";

type Props = {
  activeTab: LabTab;
  onChange: (tab: LabTab) => void;
  swaps: number;
  selectedName: string;
};

export function TopTabs({ activeTab, onChange, swaps, selectedName }: Props) {
  const isPlayground = activeTab === "playground";
  const isBlocks = activeTab === "blocks";

  return (
    <View className="mb-3 flex-row rounded-xl border border-lab-panel bg-white p-1">
      <Pressable
        onPress={() => onChange("playground")}
        accessibilityRole="tab"
        accessibilityState={{ selected: isPlayground }}
        className={
          isPlayground
            ? "flex-1 flex-row items-center justify-center gap-1.5 rounded-lg bg-lab-play py-2.5"
            : "flex-1 flex-row items-center justify-center gap-1.5 rounded-lg py-2.5"
        }
      >
        <Text
          className={
            isPlayground
              ? "text-sm font-semibold text-white"
              : "text-sm font-semibold text-lab-control"
          }
        >
          Playground
        </Text>
        {swaps > 0 && (
          <View
            className={
              isPlayground
                ? "rounded-full bg-white/20 px-1.5 py-0.5"
                : "rounded-full bg-lab-badge px-1.5 py-0.5"
            }
          >
            <Text
              className={
                isPlayground
                  ? "text-[11px] font-bold text-white"
                  : "text-[11px] font-bold text-lab-forest"
              }
            >
              {swaps}
            </Text>
          </View>
        )}
      </Pressable>

      <Pressable
        onPress={() => onChange("blocks")}
        accessibilityRole="tab"
        accessibilityState={{ selected: isBlocks }}
        className={
          isBlocks
            ? "flex-1 flex-row items-center justify-center gap-1.5 rounded-lg bg-lab-play py-2.5"
            : "flex-1 flex-row items-center justify-center gap-1.5 rounded-lg py-2.5"
        }
      >
        <Text
          className={
            isBlocks
              ? "text-sm font-semibold text-white"
              : "text-sm font-semibold text-lab-control"
          }
        >
          Blocks · {selectedName}
        </Text>
      </Pressable>
    </View>
  );
}
