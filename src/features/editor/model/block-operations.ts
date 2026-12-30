import type { Block } from "./types";

export interface BlockDropTarget {
  parentId: string | null;
  index: number;
}

interface RemoveResult {
  blocks: Block[];
  removedBlock: Block | null;
  source: BlockDropTarget | null;
}

function findBlockById(blocks: Block[], blockId: string): Block | null {
  for (const block of blocks) {
    if (block.id === blockId) {
      return block;
    }

    if (block.type === "repeat") {
      const found = findBlockById(block.children, blockId);
      if (found) {
        return found;
      }
    }
  }

  return null;
}

function removeBlockRecursive(
  blocks: Block[],
  blockId: string,
  parentId: string | null,
): RemoveResult {
  const updatedBlocks: Block[] = [];

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];

    if (block.id === blockId) {
      return {
        blocks: [...updatedBlocks, ...blocks.slice(index + 1)],
        removedBlock: block,
        source: { parentId, index },
      };
    }

    if (block.type === "repeat") {
      const result = removeBlockRecursive(block.children, blockId, block.id);

      if (result.removedBlock) {
        updatedBlocks.push({
          ...block,
          children: result.blocks,
        });

        return {
          blocks: [...updatedBlocks, ...blocks.slice(index + 1)],
          removedBlock: result.removedBlock,
          source: result.source,
        };
      }
    }

    updatedBlocks.push(block);
  }

  return {
    blocks,
    removedBlock: null,
    source: null,
  };
}

function containsBlock(blocks: Block[], blockId: string): boolean {
  return blocks.some(
    (block) =>
      block.id === blockId ||
      (block.type === "repeat" && containsBlock(block.children, blockId)),
  );
}

function clampIndex(index: number, length: number): number {
  return Number.isFinite(index)
    ? Math.max(0, Math.min(Math.trunc(index), length))
    : length;
}

function insertAt(blocks: Block[], block: Block, index: number): Block[] {
  const position = clampIndex(index, blocks.length);

  return [...blocks.slice(0, position), block, ...blocks.slice(position)];
}

function getParentChildren(
  blocks: Block[],
  parentId: string | null,
): Block[] | null {
  if (parentId === null) {
    return blocks;
  }

  const parent = findBlockById(blocks, parentId);
  if (!parent || parent.type !== "repeat") {
    return null;
  }

  return parent.children;
}

function insertIntoParent(
  blocks: Block[],
  block: Block,
  target: BlockDropTarget,
): Block[] | null {
  if (target.parentId === null) {
    return insertAt(blocks, block, target.index);
  }

  const parentIndex = blocks.findIndex((item) => item.id === target.parentId);

  if (parentIndex !== -1) {
    const parent = blocks[parentIndex];

    if (parent.type !== "repeat") {
      return null;
    }

    const updatedBlocks = [...blocks];

    updatedBlocks[parentIndex] = {
      ...parent,
      children: insertAt(parent.children, block, target.index),
    };

    return updatedBlocks;
  }

  for (let index = 0; index < blocks.length; index++) {
    const current = blocks[index];

    if (current.type !== "repeat") {
      continue;
    }

    const updatedChildren = insertIntoParent(current.children, block, target);

    if (updatedChildren !== null) {
      const updatedBlocks = [...blocks];

      updatedBlocks[index] = {
        ...current,
        children: updatedChildren,
      };

      return updatedBlocks;
    }
  }

  return null;
}

/**
 * Checks whether moving `blockId` into `parentId` is structurally valid
 * (the block exists, the target parent is root or an existing repeat block,
 * and a repeat block is not being moved into itself or one of its descendants).
 */
export function canMoveBlockToParent(
  program: Block[],
  blockId: string,
  parentId: string | null,
): boolean {
  const draggedBlock = findBlockById(program, blockId);
  if (!draggedBlock) {
    return false;
  }

  if (parentId === null) {
    return true;
  }

  if (draggedBlock.id === parentId) {
    return false;
  }

  if (
    draggedBlock.type === "repeat" &&
    containsBlock(draggedBlock.children, parentId)
  ) {
    return false;
  }

  return getParentChildren(program, parentId) !== null;
}

export function insertBlockIntoProgram(
  program: Block[],
  block: Block,
  target: BlockDropTarget,
): Block[] | null {
  if (containsBlock(program, block.id)) {
    return null;
  }

  return insertIntoParent(program, block, target);
}

export function removeBlockFromProgram(
  program: Block[],
  blockId: string,
): Block[] {
  const result = removeBlockRecursive(program, blockId, null);

  return result.removedBlock ? result.blocks : program;
}

export function updateBlockInProgram(
  program: Block[],
  blockId: string,
  updater: (block: Block) => Block,
): Block[] {
  let changed = false;

  const updated = program.map((block) => {
    if (block.id === blockId) {
      const next = updater(block);
      if (next !== block) {
        changed = true;
      }
      return next;
    }

    if (block.type === "repeat") {
      const nextChildren = updateBlockInProgram(block.children, blockId, updater);
      if (nextChildren !== block.children) {
        changed = true;
        return {
          ...block,
          children: nextChildren,
        };
      }
    }

    return block;
  });

  return changed ? updated : program;
}

export function moveBlockInProgram(
  program: Block[],
  blockId: string,
  target: BlockDropTarget,
): { program: Block[]; moved: boolean } {
  if (!canMoveBlockToParent(program, blockId, target.parentId)) {
    return { program, moved: false };
  }

  const result = removeBlockRecursive(program, blockId, null);

  if (!result.removedBlock || !result.source) {
    return { program, moved: false };
  }

  const targetList = getParentChildren(result.blocks, target.parentId);
  if (targetList === null) {
    return { program, moved: false };
  }

  let targetIndex = target.index;

  if (
    result.source.parentId === target.parentId &&
    result.source.index < targetIndex
  ) {
    targetIndex -= 1;
  }

  const clampedTargetIndex = clampIndex(targetIndex, targetList.length);

  if (
    result.source.parentId === target.parentId &&
    result.source.index === clampedTargetIndex
  ) {
    return { program, moved: false };
  }

  const updatedProgram = insertIntoParent(result.blocks, result.removedBlock, {
    parentId: target.parentId,
    index: clampedTargetIndex,
  });

  if (updatedProgram === null) {
    return { program, moved: false };
  }

  return {
    program: updatedProgram,
    moved: true,
  };
}
