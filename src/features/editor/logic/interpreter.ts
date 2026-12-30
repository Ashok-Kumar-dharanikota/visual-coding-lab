import type { Block } from '../model/types';

export const DEFAULT_MOTION_STEP_MS = 300;
export const MAX_REPEAT_COUNT = 100;
export const MAX_COMPILED_STEPS = 2000;

export type ExecutableStep =
  | {
      kind: 'move';
      steps: number;
      durationMs: number;
    }
  | {
      kind: 'turn';
      degrees: number;
      durationMs: number;
    }
  | {
      kind: 'goTo';
      x: number;
      y: number;
      durationMs: number;
    }
  | {
      kind: 'say';
      message: string;
      durationMs: number;
    }
  | {
      kind: 'think';
      message: string;
      durationMs: number;
    };

function toSafeDurationMs(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 0;
  }

  return Math.round(seconds * 1000);
}

function toSafeRepeatCount(count: number): number {
  if (!Number.isFinite(count) || count <= 0) {
    return 0;
  }

  return Math.min(Math.trunc(count), MAX_REPEAT_COUNT);
}

/**
 * Recursively compiles a nested block program (including nested Repeat blocks)
 * into a flat sequence of executable steps. Keeping compilation pure and flat
 * makes playback deterministic, cancellable, and easy to inspect or swap on
 * collision.
 */
export function compileProgram(blocks: Block[]): ExecutableStep[] {
  const steps: ExecutableStep[] = [];

  const append = (list: Block[]) => {
    for (const block of list) {
      if (steps.length >= MAX_COMPILED_STEPS) {
        return;
      }

      switch (block.type) {
        case 'move':
          steps.push({
            kind: 'move',
            steps: Number.isFinite(block.steps) ? block.steps : 0,
            durationMs: DEFAULT_MOTION_STEP_MS,
          });
          break;

        case 'turn':
          steps.push({
            kind: 'turn',
            degrees: Number.isFinite(block.degrees) ? block.degrees : 0,
            durationMs: DEFAULT_MOTION_STEP_MS,
          });
          break;

        case 'goTo':
          steps.push({
            kind: 'goTo',
            x: Number.isFinite(block.x) ? block.x : 0,
            y: Number.isFinite(block.y) ? block.y : 0,
            durationMs: DEFAULT_MOTION_STEP_MS,
          });
          break;

        case 'say':
          steps.push({
            kind: 'say',
            message: block.message,
            durationMs: toSafeDurationMs(block.seconds),
          });
          break;

        case 'think':
          steps.push({
            kind: 'think',
            message: block.message,
            durationMs: toSafeDurationMs(block.seconds),
          });
          break;

        case 'repeat': {
          const iterations = toSafeRepeatCount(block.count);
          for (let i = 0; i < iterations; i++) {
            if (steps.length >= MAX_COMPILED_STEPS) {
              return;
            }
            append(block.children);
          }
          break;
        }
      }
    }
  };

  append(blocks);
  return steps;
}
