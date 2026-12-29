import type { ReactNode } from "react";
import { View } from "@/shared/tw";
import { TopTabs, type LabTab } from "./TopTabs.tsx";

type Props = {
  isWide: boolean;
  activeTab: LabTab;
  onTabChange: (tab: LabTab) => void;
  swaps: number;
  selectedName: string;
  editor: ReactNode;
  stage: ReactNode;
};

const activePaneStyle = { opacity: 1, zIndex: 1 } as const;
const hiddenPaneStyle = {
  position: "absolute" as const,
  top: 0,
  left: 0,
  right: 0,
  opacity: 0,
  zIndex: 0,
};

export function LabLayout({
  isWide,
  activeTab,
  onTabChange,
  swaps,
  selectedName,
  editor,
  stage,
}: Props) {
  if (isWide) {
    return (
      <View className="flex-row items-start gap-4">
        <View style={{ flex: 1.36, minWidth: 0 }}>{editor}</View>
        <View style={{ flex: 1, minWidth: 0 }}>{stage}</View>
      </View>
    );
  }

  return (
    <View>
      <TopTabs
        activeTab={activeTab}
        onChange={onTabChange}
        swaps={swaps}
        selectedName={selectedName}
      />
      {/* Keep both mounted with opacity/zIndex/pointerEvents (not display:none) so Android Fabric keeps the native DomWebView attached. */}
      <View className="relative">
        <View
          collapsable={false}
          pointerEvents={activeTab === "playground" ? "auto" : "none"}
          style={activeTab === "playground" ? activePaneStyle : hiddenPaneStyle}
        >
          {stage}
        </View>
        <View
          collapsable={false}
          pointerEvents={activeTab === "blocks" ? "auto" : "none"}
          style={activeTab === "blocks" ? activePaneStyle : hiddenPaneStyle}
        >
          {editor}
        </View>
      </View>
    </View>
  );
}
