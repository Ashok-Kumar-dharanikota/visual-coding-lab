import { STAGE } from "../simulation/constants.ts";
import type { SpriteFrame } from "../simulation/types.ts";

export interface BubblePosition {
  leftPct: number;
  bottomPct: number;
}

export function getBubblePosition(frame: SpriteFrame): BubblePosition {
  return {
    leftPct: Math.min(76, Math.max(24, 50 + (frame.x / STAGE.width) * 100)),
    bottomPct: Math.min(
      86,
      Math.max(22, 50 + (frame.y / STAGE.height) * 100 + 8),
    ),
  };
}
