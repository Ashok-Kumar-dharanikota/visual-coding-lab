import type { Sprite } from '../model/types';

import {
  clampToStage,
  moveBySteps,
  normalizeDirection,
} from './coordinates';
import { compileProgram, type ExecutableStep } from './interpreter';

export interface SpriteBubble {
  kind: 'say' | 'think';
  message: string;
}

export interface SpriteSnapshot {
  x: number;
  y: number;
  direction: number;
}

export interface SpriteRuntime {
  id: string;
  x: number;
  y: number;
  direction: number;
  bubble: SpriteBubble | null;
  steps: ExecutableStep[];
  stepIndex: number;
  stepElapsedMs: number;
  stepStart: SpriteSnapshot | null;
  isDone: boolean;
}

function takeSnapshot(runtime: SpriteRuntime): SpriteSnapshot {
  return {
    x: runtime.x,
    y: runtime.y,
    direction: runtime.direction,
  };
}

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

function applyStepAtProgress(
  start: SpriteSnapshot,
  step: ExecutableStep,
  progress: number
): { x: number; y: number; direction: number; bubble: SpriteBubble | null } {
  const t = Math.max(0, Math.min(1, progress));

  switch (step.kind) {
    case 'move': {
      const target = moveBySteps(
        start.x,
        start.y,
        start.direction,
        step.steps
      );
      return {
        x: lerp(start.x, target.x, t),
        y: lerp(start.y, target.y, t),
        direction: start.direction,
        bubble: null,
      };
    }

    case 'turn':
      return {
        x: start.x,
        y: start.y,
        direction: normalizeDirection(start.direction + step.degrees * t),
        bubble: null,
      };

    case 'goTo': {
      const target = clampToStage(step.x, step.y);
      return {
        x: lerp(start.x, target.x, t),
        y: lerp(start.y, target.y, t),
        direction: start.direction,
        bubble: null,
      };
    }

    case 'say':
      return {
        x: start.x,
        y: start.y,
        direction: start.direction,
        bubble: t < 1 ? { kind: 'say', message: step.message } : null,
      };

    case 'think':
      return {
        x: start.x,
        y: start.y,
        direction: start.direction,
        bubble: t < 1 ? { kind: 'think', message: step.message } : null,
      };
  }
}

export function createSpriteRuntime(sprite: Sprite): SpriteRuntime {
  const steps = compileProgram(sprite.program);

  return {
    id: sprite.id,
    x: sprite.x,
    y: sprite.y,
    direction: normalizeDirection(sprite.direction),
    bubble: null,
    steps,
    stepIndex: 0,
    stepElapsedMs: 0,
    stepStart: null,
    isDone: steps.length === 0,
  };
}

export function createInitialRuntimes(
  sprites: Sprite[]
): Record<string, SpriteRuntime> {
  const runtimes: Record<string, SpriteRuntime> = {};

  for (const sprite of sprites) {
    runtimes[sprite.id] = createSpriteRuntime(sprite);
  }

  return runtimes;
}

/**
 * Purely advances a single sprite runtime by `deltaMs`.
 * Handles zero-duration steps and frame spikes that cross multiple steps.
 */
export function advanceSpriteRuntime(
  runtime: SpriteRuntime,
  deltaMs: number
): SpriteRuntime {
  if (runtime.isDone) {
    return runtime;
  }

  let remainingMs = Math.max(0, Number.isFinite(deltaMs) ? deltaMs : 0);
  let next: SpriteRuntime = runtime;

  while (!next.isDone) {
    const step = next.steps[next.stepIndex];

    if (!step) {
      next = {
        ...next,
        bubble: null,
        stepStart: null,
        isDone: true,
      };
      break;
    }

    const stepStart = next.stepStart ?? takeSnapshot(next);

    if (step.durationMs <= 0) {
      const completed = applyStepAtProgress(stepStart, step, 1);
      const nextIndex = next.stepIndex + 1;
      next = {
        ...next,
        ...completed,
        stepIndex: nextIndex,
        stepElapsedMs: 0,
        stepStart: null,
        isDone: nextIndex >= next.steps.length,
      };
      continue;
    }

    const totalElapsed = next.stepElapsedMs + remainingMs;

    if (totalElapsed >= step.durationMs) {
      remainingMs = totalElapsed - step.durationMs;
      const completed = applyStepAtProgress(stepStart, step, 1);
      const nextIndex = next.stepIndex + 1;
      next = {
        ...next,
        ...completed,
        stepIndex: nextIndex,
        stepElapsedMs: 0,
        stepStart: null,
        isDone: nextIndex >= next.steps.length,
      };
      continue;
    }

    const progress = totalElapsed / step.durationMs;
    const interpolated = applyStepAtProgress(stepStart, step, progress);
    next = {
      ...next,
      ...interpolated,
      stepElapsedMs: totalElapsed,
      stepStart,
    };
    break;
  }

  return next;
}

export function advanceAllRuntimes(
  runtimes: Record<string, SpriteRuntime>,
  deltaMs: number
): { runtimes: Record<string, SpriteRuntime>; allDone: boolean } {
  const nextRuntimes: Record<string, SpriteRuntime> = {};
  let allDone = true;

  for (const id of Object.keys(runtimes)) {
    const updated = advanceSpriteRuntime(runtimes[id], deltaMs);
    nextRuntimes[id] = updated;
    if (!updated.isDone) {
      allDone = false;
    }
  }

  return { runtimes: nextRuntimes, allDone };
}
