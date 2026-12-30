import type { Block, MotionBlock } from '../model/types';

import type { SpriteRuntime } from './animation';
import { SPRITE_LOGICAL_SIZE } from './coordinates';
import type { ExecutableStep } from './interpreter';

// Exact edge-to-edge logical sprite size so collisions match visual contact.
export const DEFAULT_COLLISION_DISTANCE = SPRITE_LOGICAL_SIZE;

export interface CollisionPair {
  idA: string;
  idB: string;
  key: string;
}

export interface CollisionEvent extends CollisionPair {
  x: number;
  y: number;
}

export interface CollisionResolutionResult {
  runtimes: Record<string, SpriteRuntime>;
  activePairs: Set<string>;
  events: CollisionEvent[];
}

export function makeCollisionPairKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
}

export function areSpritesColliding(
  a: Pick<SpriteRuntime, 'x' | 'y'>,
  b: Pick<SpriteRuntime, 'x' | 'y'>,
  threshold: number = DEFAULT_COLLISION_DISTANCE
): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const safeThreshold = Math.max(0, threshold);

  return dx * dx + dy * dy < safeThreshold * safeThreshold;
}

/**
 * Finds the earliest normalized time t in [0, 1] at which two moving sprites
 * come closer than `threshold`. Prevents fast or large-step movements from
 * tunneling straight through each other between animation frames.
 */
function findSweptCollisionTime(
  prevA: Pick<SpriteRuntime, 'x' | 'y'>,
  currA: Pick<SpriteRuntime, 'x' | 'y'>,
  prevB: Pick<SpriteRuntime, 'x' | 'y'>,
  currB: Pick<SpriteRuntime, 'x' | 'y'>,
  threshold: number
): number | null {
  const safeThreshold = Math.max(0, threshold);
  const thresholdSq = safeThreshold * safeThreshold;

  const relStartX = prevA.x - prevB.x;
  const relStartY = prevA.y - prevB.y;
  const relMoveX = currA.x - currB.x - relStartX;
  const relMoveY = currA.y - currB.y - relStartY;

  const moveLenSq = relMoveX * relMoveX + relMoveY * relMoveY;
  if (moveLenSq === 0) {
    return relStartX * relStartX + relStartY * relStartY < thresholdSq
      ? 0
      : null;
  }

  const closestT = Math.max(
    0,
    Math.min(1, -(relStartX * relMoveX + relStartY * relMoveY) / moveLenSq)
  );
  const closestX = relStartX + relMoveX * closestT;
  const closestY = relStartY + relMoveY * closestT;

  if (closestX * closestX + closestY * closestY >= thresholdSq) {
    return null;
  }

  // Compute the earliest entry time into the collision threshold circle
  // (smaller root of |relStart + t * relMove|^2 = threshold^2) so sprites
  // snap cleanly to edge contact instead of overlapping at their midpoint.
  const c = relStartX * relStartX + relStartY * relStartY - thresholdSq;
  if (c <= 0) {
    return 0;
  }

  const b = 2 * (relStartX * relMoveX + relStartY * relMoveY);
  const discriminant = Math.max(0, b * b - 4 * moveLenSq * c);
  const entryT = (-b - Math.sqrt(discriminant)) / (2 * moveLenSq);

  return Math.max(0, Math.min(closestT, entryT));
}

export function isMotionStep(step: ExecutableStep): boolean {
  return step.kind === 'move' || step.kind === 'turn' || step.kind === 'goTo';
}

function isMotionBlock(block: Block): block is MotionBlock {
  return block.type === 'move' || block.type === 'turn' || block.type === 'goTo';
}

export function findCollidingPairs(
  runtimes: Record<string, SpriteRuntime>,
  threshold: number = DEFAULT_COLLISION_DISTANCE
): CollisionPair[] {
  const ids = Object.keys(runtimes).sort();
  const pairs: CollisionPair[] = [];

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const idA = ids[i];
      const idB = ids[j];

      if (areSpritesColliding(runtimes[idA], runtimes[idB], threshold)) {
        pairs.push({
          idA,
          idB,
          key: makeCollisionPairKey(idA, idB),
        });
      }
    }
  }

  return pairs;
}

/**
 * Exchanges each sprite's entire animation program (all compiled steps: Motion,
 * Looks, and expanded Repeat sequences) and heading, restarting both sprites
 * from step 0 at their current collision contact positions.
 */
export function swapRuntimeAnimations(
  runtimeA: SpriteRuntime,
  runtimeB: SpriteRuntime
): [SpriteRuntime, SpriteRuntime] {
  const stepsFromA = [...runtimeA.steps];
  const stepsFromB = [...runtimeB.steps];

  const nextA: SpriteRuntime = {
    ...runtimeA,
    direction: runtimeB.direction,
    bubble: null,
    steps: stepsFromB,
    stepIndex: 0,
    stepElapsedMs: 0,
    stepStart: null,
    isDone: stepsFromB.length === 0,
  };

  const nextB: SpriteRuntime = {
    ...runtimeB,
    direction: runtimeA.direction,
    bubble: null,
    steps: stepsFromA,
    stepIndex: 0,
    stepElapsedMs: 0,
    stepStart: null,
    isDone: stepsFromA.length === 0,
  };

  return [nextA, nextB];
}

function collectMotionBlocks(blocks: Block[]): MotionBlock[] {
  const result: MotionBlock[] = [];

  for (const block of blocks) {
    if (isMotionBlock(block)) {
      result.push(block);
    } else if (block.type === 'repeat') {
      result.push(...collectMotionBlocks(block.children));
    }
  }

  return result;
}

function replaceMotionBlocks(
  blocks: Block[],
  incoming: MotionBlock[],
  cursorRef: { index: number }
): Block[] {
  const next: Block[] = [];

  for (const block of blocks) {
    if (isMotionBlock(block)) {
      if (cursorRef.index < incoming.length) {
        const replacement = incoming[cursorRef.index];
        cursorRef.index += 1;
        next.push({
          ...replacement,
          id: block.id,
        });
      }
    } else if (block.type === 'repeat') {
      next.push({
        ...block,
        children: replaceMotionBlocks(block.children, incoming, cursorRef),
      });
    } else {
      next.push(block);
    }
  }

  return next;
}

/**
 * Pure AST-level helper that swaps motion blocks between two programs while
 * preserving Repeat control containers and Looks blocks.
 */
export function swapMotionBlocksInPrograms(
  programA: Block[],
  programB: Block[]
): [Block[], Block[]] {
  const motionA = collectMotionBlocks(programA);
  const motionB = collectMotionBlocks(programB);

  const nextA = replaceMotionBlocks(programA, motionB, { index: 0 });
  const nextB = replaceMotionBlocks(programB, motionA, { index: 0 });

  return [nextA, nextB];
}

/**
 * Detects collisions for the current frame (including swept segment checks
 * when `previousRuntimes` is provided) and exchanges each colliding pair's
 * full animation from start to end once per contact. Pairs stay locked in
 * `activePairs` until they separate to prevent repeated swaps during overlap.
 */
export function resolveCollisions(
  runtimes: Record<string, SpriteRuntime>,
  previousActivePairs: ReadonlySet<string>,
  threshold: number = DEFAULT_COLLISION_DISTANCE,
  previousRuntimes?: Record<string, SpriteRuntime>
): CollisionResolutionResult {
  const ids = Object.keys(runtimes).sort();
  const nextActivePairs = new Set<string>();
  const nextRuntimes: Record<string, SpriteRuntime> = { ...runtimes };
  const events: CollisionEvent[] = [];

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const idA = ids[i];
      const idB = ids[j];
      const key = makeCollisionPairKey(idA, idB);

      const currA = nextRuntimes[idA];
      const currB = nextRuntimes[idB];
      const prevA = previousRuntimes?.[idA];
      const prevB = previousRuntimes?.[idB];

      const currentlyOverlapping = areSpritesColliding(currA, currB, threshold);
      const sweptTime =
        !currentlyOverlapping && prevA && prevB
          ? findSweptCollisionTime(prevA, currA, prevB, currB, threshold)
          : null;

      const collidedThisFrame = currentlyOverlapping || sweptTime !== null;

      if (!collidedThisFrame) {
        continue;
      }

      nextActivePairs.add(key);

      // Already overlapping on the previous frame — skip repeat swap.
      if (previousActivePairs.has(key)) {
        continue;
      }

      // If a fast step tunneled across between frames, snap to the contact
      // point before swapping so sprites cleanly execute away from each other.
      const contactA =
        sweptTime !== null && prevA
          ? {
              ...currA,
              x: prevA.x + (currA.x - prevA.x) * sweptTime,
              y: prevA.y + (currA.y - prevA.y) * sweptTime,
            }
          : currA;
      const contactB =
        sweptTime !== null && prevB
          ? {
              ...currB,
              x: prevB.x + (currB.x - prevB.x) * sweptTime,
              y: prevB.y + (currB.y - prevB.y) * sweptTime,
            }
          : currB;

      const [swappedA, swappedB] = swapRuntimeAnimations(contactA, contactB);
      nextRuntimes[idA] = swappedA;
      nextRuntimes[idB] = swappedB;

      events.push({
        idA,
        idB,
        key,
        x: (contactA.x + contactB.x) / 2,
        y: (contactA.y + contactB.y) / 2,
      });
    }
  }

  return {
    runtimes: events.length > 0 ? nextRuntimes : runtimes,
    activePairs: nextActivePairs,
    events,
  };
}
