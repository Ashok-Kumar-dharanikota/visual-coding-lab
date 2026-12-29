import type { ReactNode } from "react";
import { Text, View } from "@/shared/tw";

type Props = {
  eyebrow: string;
  title: string;
  compact?: boolean;
  right?: ReactNode;
};

export function PanelHeader({ eyebrow, title, compact = false, right }: Props) {
  return (
    <View
      className={
        compact
          ? "mb-2 flex-row items-center justify-between gap-2 px-1"
          : "mb-3 flex-row items-center justify-between gap-2"
      }
    >
      <View>
        <Text className="mb-0.5 text-[11px] font-bold tracking-widest text-lab-muted">
          {eyebrow}
        </Text>
        <Text
          className={
            compact
              ? "text-lg font-bold text-lab-ink"
              : "text-xl font-bold text-lab-ink"
          }
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}
