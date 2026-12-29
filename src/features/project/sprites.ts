import { demoBlocks } from "../editor/blockly/demoBlocks.ts";
import type { BlockState } from "../editor/blockly/types.ts";
import type { Pose, SpriteFrame } from "../playground/simulation/types.ts";

export type Sprite = Pose & {
  id: string;
  name: string;
  color: string;
  saved: BlockState;
};
export const demo: Sprite[] = [
  {
    id: "1",
    name: "Pip",
    color: "#dd6245",
    x: -105,
    y: 0,
    heading: 90,
    saved: demoBlocks(10),
  },
  {
    id: "2",
    name: "Dot",
    color: "#397995",
    x: 105,
    y: 0,
    heading: 90,
    saved: demoBlocks(-10),
  },
];
const palette = [
  "#dd6245",
  "#397995",
  "#8254ab",
  "#36806a",
  "#bb7736",
  "#ad4476",
];
export const initialFrames = (sprites: Sprite[]): SpriteFrame[] =>
  sprites.map(({ id, x, y, heading }) => ({ id, x, y, heading }));

export function makeSprite(n: number): Sprite {
  return {
    id: String(n),
    name: "Sprite " + n,
    color: palette[(n - 1) % palette.length],
    x: -180 + ((n - 3) % 5) * 90,
    y: n <= 7 ? -94 : 94,
    heading: 90,
    saved: {},
  };
}
