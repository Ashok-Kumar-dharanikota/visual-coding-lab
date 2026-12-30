import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  advanceAllRuntimes,
  createInitialRuntimes,
  createSpriteRuntime,
} from "../animation.ts";
import {
  DEFAULT_COLLISION_DISTANCE,
  areSpritesColliding,
  findCollidingPairs,
  makeCollisionPairKey,
  resolveCollisions,
  swapMotionBlocksInPrograms,
} from "../collision.ts";
import { screenDeltaToLogicalDelta } from "../coordinates.ts";
import { DEFAULT_MOTION_STEP_MS } from "../interpreter.ts";
import { createInitialEditorState } from "../../model/initial-state.ts";
import type { Block, RepeatBlock, Sprite } from "../../model/types.ts";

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

describe("collision geometry & pair keys", () => {
  it("produces order-independent pair keys", () => {
    assert.equal(
      makeCollisionPairKey("sprite-cat", "sprite-robot"),
      makeCollisionPairKey("sprite-robot", "sprite-cat"),
    );
  });

  it("detects overlap accurately around threshold boundary", () => {
    assert.equal(
      areSpritesColliding(
        { x: 0, y: 0 },
        { x: DEFAULT_COLLISION_DISTANCE - 1, y: 0 },
      ),
      true,
    );
    assert.equal(
      areSpritesColliding(
        { x: 0, y: 0 },
        { x: DEFAULT_COLLISION_DISTANCE, y: 0 },
      ),
      false,
    );
  });

  it("finds all colliding pairs across multiple sprites", () => {
    const runtimes = createInitialRuntimes([
      makeSprite("a", { x: 0, y: 0 }),
      makeSprite("b", { x: 20, y: 0 }),
      makeSprite("c", { x: 200, y: 0 }),
    ]);

    const pairs = findCollidingPairs(runtimes);
    assert.equal(pairs.length, 1);
    assert.equal(pairs[0].key, "a::b");
  });

  it("converts screen drag deltas to logical stage deltas", () => {
    assert.deepEqual(screenDeltaToLogicalDelta(50, 25, 0.5), {
      x: 100,
      y: -50,
    });
  });
});

describe("resolveCollisions", () => {
  it("swaps full animations start-to-end on collision and avoids repeat swaps while overlapping", () => {
    const cat = makeSprite("cat", {
      x: -20,
      direction: 90,
      program: [
        {
          id: "r1",
          type: "repeat",
          count: 4,
          children: [{ id: "m1", type: "move", steps: 10 }],
        },
        { id: "s1", type: "say", message: "Hello", seconds: 2 },
      ],
    });
    const robot = makeSprite("robot", {
      x: 20,
      direction: 90,
      program: [
        {
          id: "r2",
          type: "repeat",
          count: 4,
          children: [{ id: "m2", type: "move", steps: -10 }],
        },
        { id: "th1", type: "think", message: "Hmm", seconds: 2 },
      ],
    });

    const initial = createInitialRuntimes([cat, robot]);

    // Advance partway through step 1 so we verify swap resets both back to step 0
    const mid = advanceAllRuntimes(initial, DEFAULT_MOTION_STEP_MS * 1.5);
    assert.equal(mid.runtimes.cat.stepIndex, 1);
    assert.equal(mid.runtimes.robot.stepIndex, 1);

    // First contact: full start-to-end exchange
    const first = resolveCollisions(mid.runtimes, new Set());
    assert.equal(first.events.length, 1);
    assert.equal(first.activePairs.has("cat::robot"), true);

    // Both reset to stepIndex 0 with the other sprite's full step queue
    assert.equal(first.runtimes.cat.stepIndex, 0);
    assert.equal(first.runtimes.cat.stepElapsedMs, 0);
    assert.equal(first.runtimes.cat.steps.length, 5);
    assert.equal(first.runtimes.cat.steps[0].kind, "move");
    assert.equal(
      first.runtimes.cat.steps[0].kind === "move" &&
        first.runtimes.cat.steps[0].steps,
      -10,
    );
    assert.equal(first.runtimes.cat.steps[4].kind, "think");
    assert.equal(
      first.runtimes.cat.steps[4].kind === "think" &&
        first.runtimes.cat.steps[4].message,
      "Hmm",
    );

    assert.equal(first.runtimes.robot.stepIndex, 0);
    assert.equal(first.runtimes.robot.stepElapsedMs, 0);
    assert.equal(first.runtimes.robot.steps.length, 5);
    assert.equal(
      first.runtimes.robot.steps[0].kind === "move" &&
        first.runtimes.robot.steps[0].steps,
      10,
    );
    assert.equal(first.runtimes.robot.steps[4].kind, "say");
    assert.equal(
      first.runtimes.robot.steps[4].kind === "say" &&
        first.runtimes.robot.steps[4].message,
      "Hello",
    );

    // Still overlapping on next frame: must NOT swap back
    const second = resolveCollisions(first.runtimes, first.activePairs);
    assert.equal(second.events.length, 0);
    assert.equal(second.activePairs.has("cat::robot"), true);
    assert.equal(second.runtimes.cat.steps[4].kind, "think");

    // Advance through all 4 full Move steps so sprites separate and reach swapped Looks bubbles
    const moved = advanceAllRuntimes(second.runtimes, DEFAULT_MOTION_STEP_MS * 4.5);
    assert.ok(moved.runtimes.cat.x < -40);
    assert.ok(moved.runtimes.robot.x > 40);
    assert.deepEqual(moved.runtimes.cat.bubble, { kind: "think", message: "Hmm" });
    assert.deepEqual(moved.runtimes.robot.bubble, { kind: "say", message: "Hello" });

    const separated = resolveCollisions(moved.runtimes, second.activePairs);
    assert.equal(separated.activePairs.size, 0);
  });

  it("swaps headings for opposite-facing sprites moving forward", () => {
    const cat = makeSprite("cat", {
      x: -10,
      direction: 90,
      program: [{ id: "m1", type: "move", steps: 10 }],
    });
    const robot = makeSprite("robot", {
      x: 10,
      direction: -90,
      program: [{ id: "m2", type: "move", steps: 10 }],
    });

    const initial = createInitialRuntimes([cat, robot]);
    const resolved = resolveCollisions(initial, new Set());
    assert.equal(resolved.runtimes.cat.direction, -90);
    assert.equal(resolved.runtimes.robot.direction, 90);

    const afterMove = advanceAllRuntimes(
      resolved.runtimes,
      DEFAULT_MOTION_STEP_MS,
    );
    assert.ok(afterMove.runtimes.cat.x < -10);
    assert.ok(afterMove.runtimes.robot.x > 10);
  });

  it("clears active bubbles and restarts each sprite with the other's full sequence", () => {
    const catRt = {
      ...createSpriteRuntime(
        makeSprite("cat", {
          x: -5,
          direction: 90,
          program: [
            { id: "s1", type: "say", message: "Meow", seconds: 2 },
            { id: "m1", type: "move", steps: 15 },
          ],
        }),
      ),
      bubble: { kind: "say" as const, message: "Meow" },
      stepElapsedMs: 400,
      stepStart: { x: -5, y: 0, direction: 90 },
    };
    const robotRt = createSpriteRuntime(
      makeSprite("robot", {
        x: 5,
        direction: 90,
        program: [
          { id: "m2", type: "move", steps: -25 },
          { id: "th1", type: "think", message: "Beep", seconds: 1 },
        ],
      }),
    );

    const resolved = resolveCollisions(
      { cat: catRt, robot: robotRt },
      new Set(),
    );

    assert.equal(resolved.runtimes.cat.bubble, null);
    assert.equal(resolved.runtimes.cat.stepIndex, 0);
    assert.equal(resolved.runtimes.cat.stepElapsedMs, 0);
    assert.equal(
      resolved.runtimes.cat.steps[0].kind === "move" &&
        resolved.runtimes.cat.steps[0].steps,
      -25,
    );
    assert.equal(resolved.runtimes.cat.steps[1].kind, "think");

    assert.equal(resolved.runtimes.robot.stepIndex, 0);
    assert.equal(resolved.runtimes.robot.steps[0].kind, "say");
    assert.equal(
      resolved.runtimes.robot.steps[1].kind === "move" &&
        resolved.runtimes.robot.steps[1].steps,
      15,
    );
  });

  it("transfers full animation when colliding with a stationary sprite", () => {
    const mover = makeSprite("mover", {
      x: 0,
      direction: 90,
      program: [
        { id: "m1", type: "move", steps: 30 },
        { id: "s1", type: "say", message: "Tag!", seconds: 1 },
      ],
    });
    const idle = makeSprite("idle", {
      x: 10,
      direction: 90,
      program: [],
    });

    const resolved = resolveCollisions(
      createInitialRuntimes([mover, idle]),
      new Set(),
    );

    assert.equal(resolved.runtimes.mover.isDone, true);
    assert.equal(resolved.runtimes.idle.isDone, false);
    assert.equal(resolved.runtimes.idle.steps.length, 2);
    assert.equal(
      resolved.runtimes.idle.steps[0].kind === "move" &&
        resolved.runtimes.idle.steps[0].steps,
      30,
    );
    assert.equal(resolved.runtimes.idle.steps[1].kind, "say");
  });

  it("end-to-end: default Cat and Robot exchange full Repeat+Looks animations from start to end", () => {
    const state = createInitialEditorState();
    const sprites: Sprite[] = state.sprites.map((sprite) =>
      sprite.id === "sprite-cat"
        ? {
            ...sprite,
            program: [
              {
                id: "r-cat",
                type: "repeat",
                count: 10,
                children: [{ id: "m-cat", type: "move", steps: 10 }],
              },
              { id: "s-cat", type: "say", message: "Hello", seconds: 2 },
            ],
          }
        : {
            ...sprite,
            program: [
              {
                id: "r-robot",
                type: "repeat",
                count: 10,
                children: [{ id: "m-robot", type: "move", steps: -10 }],
              },
              { id: "th-robot", type: "think", message: "Hmm", seconds: 2 },
            ],
          },
    );

    let runtimes = createInitialRuntimes(sprites);
    let activePairs = new Set<string>();
    let swaps = 0;

    let catSawThink = false;
    let robotSawSay = false;

    for (let frame = 0; frame < 200; frame++) {
      const advanced = advanceAllRuntimes(runtimes, 50);
      const resolved = resolveCollisions(
        advanced.runtimes,
        activePairs,
        DEFAULT_COLLISION_DISTANCE,
        runtimes,
      );
      runtimes = resolved.runtimes;
      activePairs = resolved.activePairs;
      swaps += resolved.events.length;

      if (runtimes["sprite-cat"].bubble?.kind === "think") catSawThink = true;
      if (runtimes["sprite-robot"].bubble?.kind === "say") robotSawSay = true;
    }

    assert.equal(swaps, 1);
    assert.equal(catSawThink, true);
    assert.equal(robotSawSay, true);
    // Cat started near -28 at collision and ran all 10 swapped Move -10 steps -> -128
    assert.ok(runtimes["sprite-cat"].x < -120);
    // Robot started near +28 at collision and ran all 10 swapped Move +10 steps -> +128
    assert.ok(runtimes["sprite-robot"].x > 120);
  });

  it("prevents tunneling when fast sprites cross each other in a single frame", () => {
    const cat = makeSprite("cat", {
      x: -60,
      direction: 90,
      program: [{ id: "m1", type: "move", steps: 200 }],
    });
    const robot = makeSprite("robot", {
      x: 60,
      direction: 90,
      program: [{ id: "m2", type: "move", steps: -200 }],
    });

    const prev = createInitialRuntimes([cat, robot]);
    const adv = advanceAllRuntimes(prev, 150);
    assert.ok(adv.runtimes.cat.x > 0 && adv.runtimes.robot.x < 0);

    const resolved = resolveCollisions(
      adv.runtimes,
      new Set(),
      DEFAULT_COLLISION_DISTANCE,
      prev,
    );
    assert.equal(resolved.events.length, 1);
    assert.ok(resolved.runtimes.cat.x < 0);
    assert.ok(resolved.runtimes.robot.x > 0);
    assert.equal(
      resolved.runtimes.cat.steps[0].kind === "move" &&
        resolved.runtimes.cat.steps[0].steps,
      -200,
    );
  });
});

describe("swapMotionBlocksInPrograms (AST)", () => {
  it("swaps motion blocks inside Repeat while preserving Control and Looks", () => {
    const programA: Block[] = [
      {
        id: "r1",
        type: "repeat",
        count: 5,
        children: [
          { id: "m1", type: "move", steps: 10 },
          { id: "s1", type: "say", message: "Hi", seconds: 2 },
        ],
      },
    ];
    const programB: Block[] = [
      {
        id: "r2",
        type: "repeat",
        count: 3,
        children: [
          { id: "m2", type: "move", steps: -10 },
          { id: "th1", type: "think", message: "Hmm", seconds: 1 },
        ],
      },
    ];

    const [nextA, nextB] = swapMotionBlocksInPrograms(programA, programB);
    const repeatA = nextA[0] as RepeatBlock;
    const repeatB = nextB[0] as RepeatBlock;

    assert.equal(repeatA.count, 5);
    assert.equal(repeatB.count, 3);
    assert.equal(
      repeatA.children[0].type === "move" && repeatA.children[0].steps,
      -10,
    );
    assert.equal(repeatA.children[1].type, "say");
    assert.equal(
      repeatB.children[0].type === "move" && repeatB.children[0].steps,
      10,
    );
    assert.equal(repeatB.children[1].type, "think");
  });
});
