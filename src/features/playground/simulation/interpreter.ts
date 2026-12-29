import { clamp, rad } from "../../../shared/utils/math.ts";
import { STAGE, STEP_MS } from "./constants.ts";
import type { Action, Actor, Command, Program } from "./types.ts";

const minAction = 85;

function next(
  program: Program,
): Exclude<Command, { kind: "repeat" }> | undefined {
  // Each repeat holds a cursor instead of expanding to a potentially huge array.
  for (let work = 0; work < 500 && program.cursors.length; work++) {
    const cursor = program.cursors.at(-1)!;
    if (cursor.index >= cursor.commands.length) {
      if (--cursor.repeats > 0) cursor.index = 0;
      else program.cursors.pop();
      continue;
    }
    const cmd = cursor.commands[cursor.index++];
    if (cmd.kind !== "repeat") return cmd;
    if (cmd.times > 0 && cmd.body.length) {
      program.cursors.push({
        commands: cmd.body,
        index: 0,
        repeats: cmd.times,
      });
    }
  }
}

function begin(actor: Actor) {
  const { program, pose } = actor;
  if (program.done || program.action) return;
  const cmd = next(program);
  if (!cmd) {
    if (program.cursors.length === 0) program.done = true;
    return;
  }
  const motion = (remaining: number, dx = 0, dy = 0, turn = 0): Action => ({
    kind: "motion",
    remaining,
    dx,
    dy,
    turn,
  });
  switch (cmd.kind) {
    case "move": {
      const heading = rad(pose.heading);
      program.action = motion(
        Math.max(minAction, Math.abs(cmd.steps) * 5),
        Math.sin(heading) * cmd.steps,
        Math.cos(heading) * cmd.steps,
      );
      break;
    }
    case "turn":
      program.action = motion(150, 0, 0, cmd.degrees);
      break;
    case "goto":
      pose.x = clamp(cmd.x, STAGE.width / 2 - STAGE.radius);
      pose.y = clamp(cmd.y, STAGE.height / 2 - STAGE.radius);
      program.action = motion(minAction);
      break;
    case "say":
    case "think":
      program.action = {
        kind: "bubble",
        remaining: Math.max(STEP_MS, cmd.seconds * 1000),
        bubble: { kind: cmd.kind, text: cmd.text },
      };
      break;
  }
}

export function showMotion(actor: Actor) {
  const action = actor.program.action;
  if (action?.kind !== "motion") return;
  if (Math.hypot(action.dx, action.dy) > 1e-8) {
    actor.travelHeading = (Math.atan2(action.dx, action.dy) * 180) / Math.PI;
  } else if (Math.abs(action.turn) > 1e-8) {
    actor.travelHeading = undefined;
  }
}

export function advance(actor: Actor) {
  begin(actor);
  const action = actor.program.action;
  if (!action) return;
  const used = Math.min(STEP_MS, action.remaining);
  if (action.kind === "motion") {
    showMotion(actor);
    const ratio = used / action.remaining;
    const { pose } = actor;
    pose.x = clamp(pose.x + action.dx * ratio, STAGE.width / 2 - STAGE.radius);
    pose.y = clamp(pose.y + action.dy * ratio, STAGE.height / 2 - STAGE.radius);
    pose.heading = (pose.heading + action.turn * ratio) % 360;
    action.dx *= 1 - ratio;
    action.dy *= 1 - ratio;
    action.turn *= 1 - ratio;
  }
  action.remaining -= used;
  if (action.remaining <= 1e-7) actor.program.action = undefined;
}
