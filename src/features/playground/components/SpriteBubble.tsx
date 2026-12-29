import { STAGE } from "../simulation/constants.ts";
import type { SpriteFrame } from "../simulation/types.ts";
import { Text, View } from "@/shared/tw";

export function SpriteBubble({ frame }: { frame: SpriteFrame }) {
  if (!frame.bubble) return null;

  const leftPct = Math.min(
    76,
    Math.max(24, 50 + (frame.x / STAGE.width) * 100),
  );
  const bottomPct = Math.min(
    86,
    Math.max(22, 50 + (frame.y / STAGE.height) * 100 + 8),
  );
  const isThink = frame.bubble.kind === "think";

  return (
    <View
      pointerEvents="none"
      className={
        isThink
          ? "absolute z-10 max-w-[46%] rounded-2xl border border-dashed border-lab-bubble-border bg-white px-2.5 py-1.5"
          : "absolute z-10 max-w-[46%] rounded-xl border border-lab-bubble-border bg-white px-2.5 py-1.5"
      }
      style={{
        left: `${leftPct}%`,
        bottom: `${bottomPct}%`,
        transform: [{ translateX: -52 }],
        shadowColor: "#263b48",
        shadowOpacity: 0.12,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
      }}
    >
      <Text className="text-xs font-medium text-lab-bubble-text">
        {frame.bubble.text}
      </Text>
    </View>
  );
}
