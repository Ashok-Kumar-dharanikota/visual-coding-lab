/**
 * Logical stage coordinates following Scratch conventions:
 * - Origin (0, 0) is the center of the stage.
 * - +X points right, +Y points up.
 * - Heading 90° faces right, 0° faces up, 180° faces down, -90° faces left.
 */
export const STAGE_WIDTH = 480;
export const STAGE_HEIGHT = 360;
export const STAGE_HALF_WIDTH = STAGE_WIDTH / 2;
export const STAGE_HALF_HEIGHT = STAGE_HEIGHT / 2;

export const SPRITE_LOGICAL_SIZE = 56;
export const SPRITE_HALF_SIZE = SPRITE_LOGICAL_SIZE / 2;

const MAX_X = STAGE_HALF_WIDTH - SPRITE_HALF_SIZE;
const MAX_Y = STAGE_HALF_HEIGHT - SPRITE_HALF_SIZE;

export interface Point {
  x: number;
  y: number;
}

export function normalizeDirection(degrees: number): number {
  if (!Number.isFinite(degrees)) return 90;

  let normalized = ((degrees + 180) % 360 + 360) % 360 - 180;
  if (normalized === -180) {
    normalized = 180;
  }

  return normalized;
}

export function clampToStage(x: number, y: number): Point {
  return {
    x: Math.max(-MAX_X, Math.min(MAX_X, Number.isFinite(x) ? x : 0)),
    y: Math.max(-MAX_Y, Math.min(MAX_Y, Number.isFinite(y) ? y : 0)),
  };
}

export function moveBySteps(
  x: number,
  y: number,
  direction: number,
  steps: number
): Point {
  const safeSteps = Number.isFinite(steps) ? steps : 0;
  const radians = ((90 - direction) * Math.PI) / 180;
  const nextX = x + Math.cos(radians) * safeSteps;
  const nextY = y + Math.sin(radians) * safeSteps;

  return clampToStage(nextX, nextY);
}

/**
 * Computes a uniform scale so the full logical stage fits inside any
 * rendered container (desktop, tablet, or mobile) without distortion.
 */
export function getStageScale(
  containerWidth: number,
  containerHeight: number
): number {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return 1;
  }

  return Math.min(
    containerWidth / STAGE_WIDTH,
    containerHeight / STAGE_HEIGHT
  );
}

/**
 * Converts a logical stage coordinate (center origin, +Y up) into a
 * container pixel coordinate (top-left origin, +Y down).
 */
export function logicalToScreen(
  logicalX: number,
  logicalY: number,
  containerWidth: number,
  containerHeight: number
): Point {
  const scale = getStageScale(containerWidth, containerHeight);

  return {
    x: containerWidth / 2 + logicalX * scale,
    y: containerHeight / 2 - logicalY * scale,
  };
}

/**
 * Converts a screen pixel drag delta (origin top-left, +Y down) into a
 * logical stage delta (origin center, +Y up).
 */
export function screenDeltaToLogicalDelta(
  deltaX: number,
  deltaY: number,
  scale: number
): Point {
  const safeScale = scale > 0 ? scale : 1;

  return {
    x: deltaX / safeScale,
    y: -deltaY / safeScale,
  };
}
