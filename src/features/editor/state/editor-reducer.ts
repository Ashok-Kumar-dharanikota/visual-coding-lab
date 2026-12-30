import type { Block, BlockCategory, EditorState, Sprite } from "../model/types";

import { clampToStage } from "../logic/coordinates";
import {
  insertBlockIntoProgram,
  moveBlockInProgram,
  removeBlockFromProgram,
  updateBlockInProgram,
  type BlockDropTarget,
} from "../model/block-operations";

export type EditorAction =
  | {
      type: "SPRITE_ADDED";
      payload: Sprite;
    }
  | {
      type: "SPRITE_SELECTED";
      payload: string;
    }
  | {
      type: "SPRITE_POSITION_UPDATED";
      payload: {
        spriteId: string;
        x: number;
        y: number;
      };
    }
  | {
      type: "CATEGORY_SELECTED";
      payload: BlockCategory;
    }
  | {
      type: "BLOCK_ADDED";
      payload: Block;
    }
  | {
      type: "BLOCK_INSERTED";
      payload: {
        block: Block;
        target: BlockDropTarget;
      };
    }
  | {
      type: "BLOCK_REMOVED";
      payload: string;
    }
  | {
      type: "BLOCK_MOVED";
      payload: {
        blockId: string;
        target: BlockDropTarget;
      };
    }
  | {
      type: "BLOCK_UPDATED";
      payload: {
        blockId: string;
        updater: (block: Block) => Block;
      };
    };

function updateActiveProgram(
  state: EditorState,
  update: (program: Block[]) => Block[] | null,
): EditorState {
  let changed = false;

  const sprites = state.sprites.map((sprite) => {
    if (sprite.id !== state.activeSpriteId) {
      return sprite;
    }

    const program = update(sprite.program);

    if (program === null || program === sprite.program) {
      return sprite;
    }

    changed = true;

    return {
      ...sprite,
      program,
    };
  });

  return changed ? { ...state, sprites } : state;
}

export function editorReducer(
  state: EditorState,
  action: EditorAction,
): EditorState {
  switch (action.type) {
    case "SPRITE_ADDED": {
      const exists = state.sprites.some(
        (sprite) => sprite.id === action.payload.id,
      );

      if (exists) return state;

      return {
        ...state,
        sprites: [...state.sprites, action.payload],
        activeSpriteId: action.payload.id,
      };
    }

    case "SPRITE_SELECTED": {
      const exists = state.sprites.some(
        (sprite) => sprite.id === action.payload,
      );

      if (!exists) return state;

      return {
        ...state,
        activeSpriteId: action.payload,
      };
    }

    case "SPRITE_POSITION_UPDATED": {
      const clamped = clampToStage(action.payload.x, action.payload.y);
      let changed = false;

      const sprites = state.sprites.map((sprite) => {
        if (sprite.id !== action.payload.spriteId) {
          return sprite;
        }

        if (sprite.x === clamped.x && sprite.y === clamped.y) {
          return sprite;
        }

        changed = true;
        return {
          ...sprite,
          x: clamped.x,
          y: clamped.y,
        };
      });

      return changed ? { ...state, sprites } : state;
    }

    case "CATEGORY_SELECTED":
      return {
        ...state,
        selectedCategory: action.payload,
      };

    case "BLOCK_ADDED":
      return updateActiveProgram(state, (program) =>
        insertBlockIntoProgram(program, action.payload, {
          parentId: null,
          index: program.length,
        }),
      );

    case "BLOCK_INSERTED":
      return updateActiveProgram(state, (program) =>
        insertBlockIntoProgram(
          program,
          action.payload.block,
          action.payload.target,
        ),
      );

    case "BLOCK_REMOVED":
      return updateActiveProgram(state, (program) =>
        removeBlockFromProgram(program, action.payload),
      );

    case "BLOCK_MOVED":
      return updateActiveProgram(state, (program) => {
        const result = moveBlockInProgram(
          program,
          action.payload.blockId,
          action.payload.target,
        );

        return result.moved ? result.program : null;
      });

    case "BLOCK_UPDATED":
      return updateActiveProgram(state, (program) =>
        updateBlockInProgram(
          program,
          action.payload.blockId,
          action.payload.updater,
        ),
      );

    default:
      return state;
  }
}
