import test from "node:test";
import assert from "node:assert/strict";
import {
  exchangeScripts,
  restoreScripts,
} from "../src/features/project/scriptAssignments.ts";
import {
  boundPosition,
  stagePoint,
} from "../src/features/playground/simulation/stagePosition.ts";
import { createPlayback } from "../src/features/playground/simulation/createPlayback.ts";
import { STEP_MS } from "../src/features/playground/simulation/constants.ts";
import { compileState } from "../src/features/editor/blockly/compileState.ts";
import { demoBlocks } from "../src/features/editor/blockly/demoBlocks.ts";

function run(sim, limit = 1000) {
  for (let n = 0; n < limit && sim.frame().active; n++) sim.tick(STEP_MS);
  assert.equal(sim.frame().active, false, "playback should finish");
  return sim.frame();
}
const sprite = (id, x, commands) => ({ id, x, y: 0, heading: 90, commands });

test("motion and nested repeats run in order using stage coordinates", () => {
  const sim = createPlayback([
    sprite("one", 0, [
      { kind: "goto", x: 12, y: 15 },
      { kind: "turn", degrees: -90 },
      {
        kind: "repeat",
        times: 2,
        body: [
          { kind: "repeat", times: 3, body: [{ kind: "move", steps: 5 }] },
        ],
      },
    ]),
  ]);
  const [s] = run(sim).sprites;
  assert.ok(Math.abs(s.x - 12) < 1e-6);
  assert.ok(Math.abs(s.y - 45) < 1e-6);
  assert.ok(Math.abs(s.heading) < 1e-6);
});

test("say and think show distinct bubbles in sequence and clear them", () => {
  const sim = createPlayback([
    sprite("one", 0, [
      { kind: "say", text: "Hi", seconds: 0.2 },
      { kind: "think", text: "Hmm", seconds: 0.2 },
    ]),
  ]);
  sim.tick(STEP_MS);
  assert.deepEqual(sim.frame().sprites[0].bubble, { kind: "say", text: "Hi" });
  for (let i = 0; i < 25; i++) sim.tick(STEP_MS);
  assert.deepEqual(sim.frame().sprites[0].bubble, {
    kind: "think",
    text: "Hmm",
  });
  assert.equal(run(sim).sprites[0].bubble, undefined);
});

test("the opposing demo compiles and bounces by swapping unfinished scripts", () => {
  const left = demoBlocks(10);
  const right = demoBlocks(-10);
  const leftBefore = JSON.stringify(left);
  const rightBefore = JSON.stringify(right);
  const sim = createPlayback([
    sprite("left", -105, compileState(left)),
    sprite("right", 105, compileState(right)),
  ]);
  const result = run(sim);
  assert.equal(result.swapCount, 1);
  assert.deepEqual(result.lastEvent, { first: "left", second: "right" });
  assert.equal(Math.round(result.sprites[0].travelHeading), -90);
  assert.equal(Math.round(result.sprites[1].travelHeading), 90);
  assert.ok(result.sprites[0].x < -100 && result.sprites[1].x > 100);
  assert.equal(JSON.stringify(left), leftBefore);
  assert.equal(JSON.stringify(right), rightBefore);
});

test("continued overlap produces one swap, not one per frame", () => {
  const pause = [{ kind: "say", text: "Still in contact", seconds: 1 }];
  const sim = createPlayback([
    sprite("one", -10, pause),
    sprite("two", 10, pause),
  ]);
  assert.deepEqual(sim.tick(STEP_MS).newSwaps, [
    { first: "one", second: "two" },
  ]);
  assert.deepEqual(sim.tick(STEP_MS).newSwaps, []);
  assert.equal(run(sim).swapCount, 1);
});

test("stage placement converts SVG coordinates and keeps the sprite on stage", () => {
  assert.deepEqual(stagePoint({ x: 240, y: 180 }), { x: 0, y: 0 });
  assert.deepEqual(stagePoint({ x: 400, y: 80 }), { x: 160, y: 100 });
  const position = boundPosition({ x: 900, y: -500 });
  assert.deepEqual(position, { x: 223, y: -163 });
  const [placed] = createPlayback([
    { ...sprite("one", 0, []), ...position },
  ]).frame().sprites;
  assert.equal(placed.x, 223);
  assert.equal(placed.y, -163);
});

test("reset restores pre-swap scripts across multiple runs without changing untouched sprites", () => {
  const left = demoBlocks(10);
  const right = demoBlocks(-10);
  const third = demoBlocks(50);
  const current = new Map([
    ["left", left],
    ["right", right],
    ["third", third],
  ]);
  const history = new Map();
  exchangeScripts(current, history, [{ first: "left", second: "right" }]);
  assert.equal(current.get("left"), right);
  assert.equal(current.get("right"), left);
  exchangeScripts(current, history, [{ first: "right", second: "third" }]);
  const untouched = demoBlocks(150);
  current.set("added", untouched);
  assert.equal(current.get("right"), third);
  assert.deepEqual(
    [...restoreScripts(current, history)],
    ["left", "right", "third"],
  );
  assert.equal(current.get("left"), left);
  assert.equal(current.get("right"), right);
  assert.equal(current.get("third"), third);
  assert.equal(current.get("added"), untouched);
  assert.equal(restoreScripts(current, history).size, 0);
});

test("an empty workspace compiles to no actions and does not animate", () => {
  const sim = createPlayback([sprite("empty", 0, compileState({}))]);
  assert.equal(sim.frame().active, false);
  assert.equal(sim.tick(30).swapCount, 0);
});

test("compileState handles nested repeats, disabled blocks, and visual top-block ordering", () => {
  const commands = compileState({
    blocks: {
      blocks: [
        {
          type: "lab_say",
          x: 0,
          y: 120,
          fields: { TEXT: "After", SECONDS: 1 },
        },
        {
          type: "lab_repeat",
          x: 0,
          y: 10,
          fields: { TIMES: 2 },
          inputs: {
            BODY: {
              block: {
                type: "lab_move",
                fields: { STEPS: 5 },
                next: {
                  block: {
                    type: "lab_turn",
                    enabled: false,
                    fields: { DEGREES: 90 },
                  },
                },
              },
            },
          },
        },
      ],
    },
  });
  assert.deepEqual(commands, [
    { kind: "repeat", times: 2, body: [{ kind: "move", steps: 5 }] },
    { kind: "say", text: "After", seconds: 1 },
  ]);
});
