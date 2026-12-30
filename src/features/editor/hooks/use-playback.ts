import { useCallback, useEffect, useRef, useState } from 'react';

import {
  advanceAllRuntimes,
  createInitialRuntimes,
  type SpriteRuntime,
} from '../logic/animation';
import {
  DEFAULT_COLLISION_DISTANCE,
  findCollidingPairs,
  resolveCollisions,
} from '../logic/collision';
import type { Sprite } from '../model/types';

const MAX_FRAME_DELTA_MS = 100;
const COLLISION_FLASH_MS = 1400;

export function usePlayback(
  sprites: Sprite[],
  collisionDistance: number = DEFAULT_COLLISION_DISTANCE
) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [runtimes, setRuntimes] = useState<Record<
    string,
    SpriteRuntime
  > | null>(null);
  const [collidedIds, setCollidedIds] = useState<string[]>([]);
  const [collisionCount, setCollisionCount] = useState(0);

  const rafIdRef = useRef<number | null>(null);
  const collisionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTimestampRef = useRef<number | null>(null);
  const runtimesRef = useRef<Record<string, SpriteRuntime> | null>(null);
  const activeCollisionPairsRef = useRef<Set<string>>(new Set());
  const spritesRef = useRef<Sprite[]>(sprites);
  const collisionDistanceRef = useRef<number>(collisionDistance);

  useEffect(() => {
    spritesRef.current = sprites;
  }, [sprites]);

  useEffect(() => {
    collisionDistanceRef.current = collisionDistance;
  }, [collisionDistance]);

  const clearCollisionFlash = useCallback(() => {
    if (collisionTimerRef.current !== null) {
      clearTimeout(collisionTimerRef.current);
      collisionTimerRef.current = null;
    }
    setCollidedIds([]);
  }, []);

  const flashCollision = useCallback(
    (ids: string[]) => {
      if (collisionTimerRef.current !== null) {
        clearTimeout(collisionTimerRef.current);
      }

      setCollidedIds(ids);
      collisionTimerRef.current = setTimeout(() => {
        collisionTimerRef.current = null;
        setCollidedIds([]);
      }, COLLISION_FLASH_MS);
    },
    []
  );

  const cancelLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastTimestampRef.current = null;
  }, []);

  const stop = useCallback(() => {
    cancelLoop();
    setIsPlaying(false);
  }, [cancelLoop]);

  const reset = useCallback(() => {
    cancelLoop();
    clearCollisionFlash();
    activeCollisionPairsRef.current = new Set();
    runtimesRef.current = null;
    setRuntimes(null);
    setCollisionCount(0);
    setIsPlaying(false);
  }, [cancelLoop, clearCollisionFlash]);

  const play = useCallback(() => {
    cancelLoop();
    clearCollisionFlash();

    const initial = createInitialRuntimes(spritesRef.current);
    // Seed any sprites already touching at t=0 so they don't swap before moving.
    activeCollisionPairsRef.current = new Set(
      findCollidingPairs(initial, collisionDistanceRef.current).map(
        (pair) => pair.key
      )
    );
    runtimesRef.current = initial;
    setRuntimes(initial);
    setCollisionCount(0);

    const hasRunnableSteps = Object.values(initial).some(
      (runtime) => !runtime.isDone
    );

    if (!hasRunnableSteps) {
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);

    const tick = (timestamp: number) => {
      if (lastTimestampRef.current === null) {
        lastTimestampRef.current = timestamp;
      }

      const rawDelta = timestamp - lastTimestampRef.current;
      lastTimestampRef.current = timestamp;

      const deltaMs = Math.max(0, Math.min(rawDelta, MAX_FRAME_DELTA_MS));
      const current = runtimesRef.current;

      if (!current) {
        stop();
        return;
      }

      const advanced = advanceAllRuntimes(current, deltaMs);
      const resolved = resolveCollisions(
        advanced.runtimes,
        activeCollisionPairsRef.current,
        collisionDistanceRef.current,
        current
      );

      activeCollisionPairsRef.current = resolved.activePairs;
      runtimesRef.current = resolved.runtimes;
      setRuntimes(resolved.runtimes);

      if (resolved.events.length > 0) {
        const ids = Array.from(
          new Set(resolved.events.flatMap((event) => [event.idA, event.idB]))
        );
        setCollisionCount((count) => count + resolved.events.length);
        flashCollision(ids);
      }

      // Re-check completion after collision resolution because a stationary
      // sprite may have just received motion steps from a colliding sprite.
      const stillRunning = Object.values(resolved.runtimes).some(
        (runtime) => !runtime.isDone
      );

      if (!stillRunning) {
        cancelLoop();
        setIsPlaying(false);
        return;
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [cancelLoop, clearCollisionFlash, flashCollision, stop]);

  useEffect(() => {
    return () => {
      cancelLoop();
      clearCollisionFlash();
    };
  }, [cancelLoop, clearCollisionFlash]);

  const hasProgram = sprites.some((sprite) => sprite.program.length > 0);
  const canReset = runtimes !== null;

  return {
    isPlaying,
    runtimes,
    collidedIds,
    collisionCount,
    hasProgram,
    canReset,
    play,
    stop,
    reset,
  };
}
