import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  canMoveBlockToParent,
  insertBlockIntoProgram,
  moveBlockInProgram,
  removeBlockFromProgram,
} from "../block-operations.ts";
import { createBlock } from "../create-block.ts";
import type { Block, RepeatBlock } from "../types.ts";

function repeat(id: string, children: Block[] = [], count = 10): RepeatBlock {
  return { id, type: "repeat", count, children };
}

function ids(blocks: Block[]): string[] {
  return blocks.map((b) => b.id);
}

describe("insertBlockIntoProgram", () => {
  it("inserts at start, middle, and end of root program without mutating original", () => {
    const a = createBlock("move", "a");
    const b = createBlock("turn", "b");
    const c = createBlock("say", "c");
    const initial: Block[] = [a, c];

    const atStart = insertBlockIntoProgram(initial, b, { parentId: null, index: 0 });
    const atMiddle = insertBlockIntoProgram(initial, b, { parentId: null, index: 1 });
    const atEnd = insertBlockIntoProgram(initial, b, { parentId: null, index: 99 });

    assert.deepEqual(ids(initial), ["a", "c"]);
    assert.deepEqual(ids(atStart!), ["b", "a", "c"]);
    assert.deepEqual(ids(atMiddle!), ["a", "b", "c"]);
    assert.deepEqual(ids(atEnd!), ["a", "c", "b"]);
  });

  it("clamps negative and non-finite indices safely", () => {
    const a = createBlock("move", "a");
    const b = createBlock("turn", "b");
    const initial: Block[] = [a];

    assert.deepEqual(
      ids(insertBlockIntoProgram(initial, b, { parentId: null, index: -5 })!),
      ["b", "a"],
    );
    assert.deepEqual(
      ids(insertBlockIntoProgram(initial, b, { parentId: null, index: Number.NaN })!),
      ["a", "b"],
    );
  });

  it("inserts into a repeat block and into deeply nested repeat blocks", () => {
    const inner = repeat("r2");
    const outer = repeat("r1", [inner]);
    const move = createBlock("move", "m1");

    const updated = insertBlockIntoProgram([outer], move, {
      parentId: "r2",
      index: 0,
    });

    assert.ok(updated);
    const updatedOuter = updated[0] as RepeatBlock;
    const updatedInner = updatedOuter.children[0] as RepeatBlock;
    assert.deepEqual(ids(updatedInner.children), ["m1"]);
    // Original nested tree stays untouched
    assert.deepEqual(inner.children, []);
  });

  it("rejects duplicate block IDs and non-repeat or missing parents", () => {
    const a = createBlock("move", "a");
    const b = createBlock("turn", "b");
    const program: Block[] = [a];

    assert.equal(
      insertBlockIntoProgram(program, a, { parentId: null, index: 0 }),
      null,
    );
    assert.equal(
      insertBlockIntoProgram(program, b, { parentId: "a", index: 0 }),
      null,
    );
    assert.equal(
      insertBlockIntoProgram(program, b, { parentId: "missing", index: 0 }),
      null,
    );
  });
});

describe("removeBlockFromProgram", () => {
  it("removes root and deeply nested blocks while preserving untouched references", () => {
    const nested = createBlock("move", "m1");
    const untouched = createBlock("say", "s1");
    const program: Block[] = [repeat("r1", [repeat("r2", [nested])]), untouched];

    const afterNestedRemove = removeBlockFromProgram(program, "m1");
    const r1 = afterNestedRemove[0] as RepeatBlock;
    const r2 = r1.children[0] as RepeatBlock;
    assert.deepEqual(r2.children, []);
    assert.equal(afterNestedRemove[1], untouched);

    const sameRef = removeBlockFromProgram(program, "does-not-exist");
    assert.equal(sameRef, program);
  });
});

describe("moveBlockInProgram & canMoveBlockToParent", () => {
  it("reorders blocks forward and backward in root", () => {
    const program: Block[] = [
      createBlock("move", "a"),
      createBlock("turn", "b"),
      createBlock("say", "c"),
    ];

    const forward = moveBlockInProgram(program, "a", { parentId: null, index: 3 });
    assert.equal(forward.moved, true);
    assert.deepEqual(ids(forward.program), ["b", "c", "a"]);

    const backward = moveBlockInProgram(program, "c", { parentId: null, index: 0 });
    assert.equal(backward.moved, true);
    assert.deepEqual(ids(backward.program), ["c", "a", "b"]);
  });

  it("treats same-slot and clamped past-end moves as no-ops", () => {
    const program: Block[] = [createBlock("move", "a"), createBlock("turn", "b")];

    assert.equal(
      moveBlockInProgram(program, "a", { parentId: null, index: 0 }).moved,
      false,
    );
    assert.equal(
      moveBlockInProgram(program, "a", { parentId: null, index: 1 }).moved,
      false,
    );
    const pastEnd = moveBlockInProgram(program, "b", { parentId: null, index: 99 });
    assert.equal(pastEnd.moved, false);
    assert.equal(pastEnd.program, program);
  });

  it("moves blocks into Repeat, between Repeats, and out to root", () => {
    const m = createBlock("move", "m");
    const program: Block[] = [m, repeat("r1"), repeat("r2")];

    const intoR1 = moveBlockInProgram(program, "m", { parentId: "r1", index: 0 });
    assert.equal(intoR1.moved, true);
    assert.deepEqual(ids((intoR1.program[0] as RepeatBlock).children), ["m"]);

    const intoR2 = moveBlockInProgram(intoR1.program, "m", {
      parentId: "r2",
      index: 0,
    });
    assert.equal(intoR2.moved, true);
    assert.deepEqual((intoR2.program[0] as RepeatBlock).children, []);
    assert.deepEqual(ids((intoR2.program[1] as RepeatBlock).children), ["m"]);

    const outToRoot = moveBlockInProgram(intoR2.program, "m", {
      parentId: null,
      index: 0,
    });
    assert.equal(outToRoot.moved, true);
    assert.deepEqual(ids(outToRoot.program), ["m", "r1", "r2"]);
  });

  it("rejects moving a repeat block into itself or its descendants", () => {
    const inner = repeat("r2", [createBlock("move", "m")]);
    const outer = repeat("r1", [inner]);
    const other = repeat("r3");
    const program: Block[] = [outer, other];

    assert.equal(canMoveBlockToParent(program, "r1", "r1"), false);
    assert.equal(canMoveBlockToParent(program, "r1", "r2"), false);
    assert.equal(canMoveBlockToParent(program, "r1", "r3"), true);
    assert.equal(canMoveBlockToParent(program, "r1", "m"), false);
    assert.equal(canMoveBlockToParent(program, "r1", null), true);

    const selfDrop = moveBlockInProgram(program, "r1", { parentId: "r1", index: 0 });
    assert.equal(selfDrop.moved, false);
    assert.equal(selfDrop.program, program);

    const childDrop = moveBlockInProgram(program, "r1", { parentId: "r2", index: 0 });
    assert.equal(childDrop.moved, false);
    assert.equal(childDrop.program, program);

    const validMove = moveBlockInProgram(program, "r1", { parentId: "r3", index: 0 });
    assert.equal(validMove.moved, true);
    assert.deepEqual(ids((validMove.program[0] as RepeatBlock).children), ["r1"]);
  });
});
