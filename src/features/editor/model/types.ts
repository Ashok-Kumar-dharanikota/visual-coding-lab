export type BlockCategory = "motion" | "looks" | "control";

interface BaseBlock {
  id: string;
}

export type MotionBlock =
  | (BaseBlock & {
      type: "move";
      steps: number;
    })
  | (BaseBlock & {
      type: "turn";
      degrees: number;
    })
  | (BaseBlock & {
      type: "goTo";
      x: number;
      y: number;
    });

export type LooksBlock =
  | (BaseBlock & {
      type: "say";
      message: string;
      seconds: number;
    })
  | (BaseBlock & {
      type: "think";
      message: string;
      seconds: number;
    });

export interface RepeatBlock extends BaseBlock {
  type: "repeat";
  count: number;
  children: Block[];
}

export type Block = MotionBlock | LooksBlock | RepeatBlock;

export interface Sprite {
  id: string;
  name: string;

  x: number;
  y: number;
  direction: number;

  program: Block[];
}

export interface EditorState {
  sprites: Sprite[];
  activeSpriteId: string;
  selectedCategory: BlockCategory;
}
