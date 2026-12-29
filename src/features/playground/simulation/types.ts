export type Command =
  | { kind: "move"; steps: number }
  | { kind: "turn"; degrees: number }
  | { kind: "goto"; x: number; y: number }
  | { kind: "say" | "think"; text: string; seconds: number }
  | { kind: "repeat"; times: number; body: Command[] };

export type Pose = { x: number; y: number; heading: number };
export type Bubble = { kind: "say" | "think"; text: string };
export type SpriteFrame = Pose & {
  id: string;
  bubble?: Bubble;
  travelHeading?: number;
};
export type Action =
  | { kind: "motion"; remaining: number; dx: number; dy: number; turn: number }
  | { kind: "bubble"; remaining: number; bubble: Bubble };
export type Cursor = { commands: Command[]; index: number; repeats: number };
export type Program = { cursors: Cursor[]; action?: Action; done: boolean };
export type Actor = {
  id: string;
  pose: Pose;
  program: Program;
  travelHeading?: number;
};
export type Start = Pose & { id: string; commands: Command[] };
export type Swap = { first: string; second: string };
