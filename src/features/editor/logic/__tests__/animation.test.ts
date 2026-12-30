import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  advanceAllRuntimes,
  advanceSpriteRuntime,
  createInitialRuntimes,
  createSpriteRuntime,
} from "../animation.ts";
import {
  STAGE_HEIGHT,
  STAGE_WIDTH,
  clampToStage,
  getStageScale,
  logicalToScreen,
  moveBySteps,
  normalizeDirection,
} from "../coordinates.ts";
import {
  DEFAULT_MOTION_STEP_MS,
  MAX_COMPILED_STEPS,
  compileProgram,
} from "../interpreter.ts";
import type { Block, Sprite } from "../../model/types.ts";

function makeSprite(id: string, overrides: Partial<Sprite> = {}): Sprite {
  return {
    id,
    name: id,
    x: 0,
    y: 0,
    direction: 90,
    program: [],
    ...overrides,
  };
}

describe("coordinates", () => {
  it("moves along Scratch headings (90=right, 0=up, -90=left, 180=down)", () => {
    const right = moveBySteps(0, 0, 90, 20);
    assert.ok(Math.abs(right.x - 20) < 1e-6);
    assert.ok(Math.abs(right.y) < 1e-6);

    const up = moveBySteps(0, 0, 0, 15);
    assert.ok(Math.abs(up.x) < 1e-6);
    assert.ok(Math.abs(up.y - 15) < 1e-6);

    const left = moveBySteps(0, 0, -90, 25);
    assert.ok(Math.abs(left.x + 25) < 1e-6);
    assert.ok(Math.abs(left.y) < 1e-6);

    const down = moveBySteps(0, 0, 180, 10);
    assert.ok(Math.abs(down.x) < 1e-6);
    assert.ok(Math.abs(down.y + 10) < 1e-6);
  });

  it("normalizes directions and clamps stage bounds", () => {
    assert.equal(normalizeDirection(90), 90);
    assert.equal(normalizeDirection(450), 90);
    assert.equal(normalizeDirection(-180), 180);
    assert.equal(normalizeDirection(270), -90);

    const clamped = clampToStage(999, -999);
    assert.ok(clamped.x < STAGE_WIDTH / 2);
    assert.ok(clamped.y > -STAGE_HEIGHT / 2);
  });

  it("converts logical center-origin coordinates to top-left screen pixels", () => {
    const scale = getStageScale(480, 360);
    assert.equal(scale, 1);

    assert.deepEqual(logicalToScreen(0, 0, 480, 360), { x: 240, y: 180 });
    assert.deepEqual(logicalToScreen(100, 50, 480, 360), { x: 340, y: 130 });
    assert.deepEqual(logicalToScreen(-100, -50, 480, 360), { x: 140, y: 230 });
  });
});

describe("compileProgram", () => {
  it("flattens nested Repeat blocks in exact sequential order", () => {
    const program: Block[] = [
      {
        id: "r1",
        type: "repeat",
        count: 2,
        children: [
          { id: "m1", type: "move", steps: 10 },
          {
            id: "r2",
            type: "repeat",
            count: 2,
            children: [{ id: "t1", type: "turn", degrees: 15 }],
          },
        ],
      },
      { id: "s1", type: "say", message: "Done", seconds: 2 },
    ];

    const steps = compileProgram(program);
    assert.deepEqual(
      steps.map((s) => s.kind),
      ["move", "turn", "turn", "move", "turn", "turn", "say"],
    );
    assert.equal(steps[6].durationMs, 2000);
  });

  it("caps runaway nested repeats safely", () => {
    const program: Block[] = [
      {
        id: "r1",
        type: "repeat",
        count: 100,
        children: [
          {
            id: "r2",
            type: "repeat",
            count: 100,
            children: [{ id: "m1", type: "move", steps: 1 }],
          },
        ],
      },
    ];

    const steps = compileProgram(program);
    assert.equal(steps.length, MAX_COMPILED_STEPS);
  });
});

describe("advanceSpriteRuntime & advanceAllRuntimes", () => {
  it("smoothly interpolates move, turn, goTo, and shows say/think bubbles", () => {
    const sprite = makeSprite("cat", {
      x: 0,
      y: 0,
      direction: 90,
      program: [
        { id: "m1", type: "move", steps: 40 },
        { id: "t1", type: "turn", degrees: 90 },
        { id: "g1", type: "goTo", x: 10, y: -20 },
        { id: "s1", type: "say", message: "Hi!", seconds: 1 },
        { id: "th1", type: "think", message: "Hmm", seconds: 1 },
      ],
    });

    let rt = createSpriteRuntime(sprite);

    // Mid-way through move
    rt = advanceSpriteRuntime(rt, DEFAULT_MOTION_STEP_MS / 2);
    assert.ok(Math.abs(rt.x - 20) < 1e-6);
    assert.equal(rt.isDone, false);

    // Finish move and advance halfway through turn
    rt = advanceSpriteRuntime(rt, DEFAULT_MOTION_STEP_MS);
    assert.ok(Math.abs(rt.x - 40) < 1e-6);
    assert.ok(Math.abs(rt.direction - 135) < 1e-6);

    // Finish turn and finish goTo
    rt = advanceSpriteRuntime(rt, DEFAULT_MOTION_STEP_MS * 1.5);
    assert.ok(Math.abs(rt.x - 10) < 1e-6);
    assert.ok(Math.abs(rt.y + 20) < 1e-6);
    assert.ok(Math.abs(rt.direction - 180) < 1e-6);

    // Inside say bubble
    rt = advanceSpriteRuntime(rt, 500);
    assert.deepEqual(rt.bubble, { kind: "say", message: "Hi!" });

    // Inside think bubble
    rt = advanceSpriteRuntime(rt, 800);
    assert.deepEqual(rt.bubble, { kind: "think", message: "Hmm" });

    // Finish program
    rt = advanceSpriteRuntime(rt, 1000);
    assert.equal(rt.bubble, null);
    assert.equal(rt.isDone, true);
  });

  it("handles zero-duration looks steps without getting stuck", () => {
    const sprite = makeSprite("cat", {
      program: [
        { id: "s1", type: "say", message: "Flash", seconds: 0 },
        { id: "m1", type: "move", steps: 10 },
      ],
    });

    let rt = createSpriteRuntime(sprite);
    rt = advanceSpriteRuntime(rt, DEFAULT_MOTION_STEP_MS);
    assert.ok(Math.abs(rt.x - 10) < 1e-6);
    assert.equal(rt.isDone, true);
  });

  it("executes multiple sprites concurrently without cross-sprite interference", () => {
    const cat = makeSprite("cat", {
      x: -80,
      direction: 90,
      program: [{ id: "m1", type: "move", steps: 20 }],
    });
    const robot = makeSprite("robot", {
      x: 80,
      direction: -90,
      program: [
        { id: "m2", type: "move", steps: 20 },
        { id: "s2", type: "say", message: "Beep", seconds: 1 },
      ],
    });

    const initial = createInitialRuntimes([cat, robot]);
    const step1 = advanceAllRuntimes(initial, DEFAULT_MOTION_STEP_MS);

    assert.equal(step1.allDone, false);
    assert.ok(Math.abs(step1.runtimes.cat.x - -60) < 1e-6);
    assert.equal(step1.runtimes.cat.isDone, true);
    assert.ok(Math.abs(step1.runtimes.robot.x - 60) < 1e-6);
    assert.equal(step1.runtimes.robot.isDone, false);

    // Original initial snapshot untouched
    assert.equal(initial.cat.x, -80);
    assert.equal(initial.robot.x, 80);

    const step2 = advanceAllRuntimes(step1.runtimes, 1000);
    assert.equal(step2.allDone, true);
    assert.equal(step2.runtimes.robot.bubble, null);
  });
});
