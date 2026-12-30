import { useEditorContext } from "../state/editor-context";

import type { BlockDropTarget } from "../model/block-operations";
import type { Block, BlockCategory } from "../model/types";

import { createBlock } from "../model/create-block";

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useEditor() {
  const { state, dispatch } = useEditorContext();

  const activeSprite = state.sprites.find(
    (sprite) => sprite.id === state.activeSpriteId,
  );

  function addSprite() {
    const id = createId("sprite");

    dispatch({
      type: "SPRITE_ADDED",
      payload: {
        id,
        name: `Sprite ${state.sprites.length + 1}`,
        x: 0,
        y: 0,
        direction: 90,
        program: [],
      },
    });
  }

  function selectSprite(spriteId: string) {
    dispatch({
      type: "SPRITE_SELECTED",
      payload: spriteId,
    });
  }

  function moveSprite(spriteId: string, x: number, y: number) {
    dispatch({
      type: "SPRITE_POSITION_UPDATED",
      payload: { spriteId, x, y },
    });
  }

  function selectCategory(category: BlockCategory) {
    dispatch({
      type: "CATEGORY_SELECTED",
      payload: category,
    });
  }

  function addBlock(type: Block["type"]) {
    const block = createBlock(type, createId("block"));

    dispatch({
      type: "BLOCK_ADDED",
      payload: block,
    });
  }

  function insertBlock(type: Block["type"], target: BlockDropTarget) {
    const block = createBlock(type, createId("block"));

    dispatch({
      type: "BLOCK_INSERTED",
      payload: {
        block,
        target,
      },
    });
  }

  function removeBlock(blockId: string) {
    dispatch({
      type: "BLOCK_REMOVED",
      payload: blockId,
    });
  }

  function moveBlock(blockId: string, target: BlockDropTarget) {
    dispatch({
      type: "BLOCK_MOVED",
      payload: {
        blockId,
        target,
      },
    });
  }

  function updateBlock(blockId: string, updater: (block: Block) => Block) {
    dispatch({
      type: "BLOCK_UPDATED",
      payload: {
        blockId,
        updater,
      },
    });
  }

  return {
    state,
    activeSprite,
    addSprite,
    selectSprite,
    moveSprite,
    selectCategory,
    addBlock,
    insertBlock,
    removeBlock,
    moveBlock,
    updateBlock,
  };
}
