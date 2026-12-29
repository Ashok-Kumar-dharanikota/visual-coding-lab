import { useEffect, useRef, useState } from "react";
import { createPlayback } from "../domain/playback/createPlayback.ts";
import type { Position } from "../domain/playback/stagePosition.ts";
import type { Start, Swap } from "../domain/playback/types.ts";
import { initialFrames } from "../project/sprites.ts";
import type { Sprite } from "../project/sprites.ts";

type Run = Start & { name: string };

export function useUniversalPlayback(sprites: Sprite[]) {
  const [frames, setFrames] = useState(() => initialFrames(sprites));
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("Ready to play");
  const [error, setError] = useState("");
  const [swaps, setSwaps] = useState(0);
  const animation = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (animation.current !== null) cancelAnimationFrame(animation.current);
    },
    [],
  );

  function placeSprite(id: string, position: Position) {
    setFrames((current) =>
      current.map((sprite) =>
        sprite.id === id ? { ...sprite, ...position } : sprite,
      ),
    );
  }

  function resetForSprites(next: Sprite[]) {
    setFrames(initialFrames(next));
    setStatus("Ready to play");
    setSwaps(0);
    setError("");
  }

  function stop(reset = false) {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
    setRunning(false);
    setFrames((current) =>
      reset
        ? initialFrames(sprites)
        : current.map((s) => ({ ...s, bubble: undefined })),
    );
    if (reset) setSwaps(0);
    setStatus(reset ? "Stage reset" : "Stopped");
    setError("");
  }

  function play(
    compilePrograms: () => Run[],
    onSwaps: (events: Swap[]) => void,
  ) {
    setError("");
    try {
      const programs = compilePrograms();
      if (!programs.some((s) => s.commands.length)) {
        setStatus("Ready to play");
        setError("Drag a block into a sprite’s script before playing.");
        return;
      }
      const playback = createPlayback(programs);
      setFrames(playback.frame().sprites);
      setSwaps(0);
      setRunning(true);
      setStatus("Playing all sprites");
      let last = Date.now();
      let collisionStatus = "";
      const redraw = () => {
        const now = Date.now();
        const frame = playback.tick(now - last);
        last = now;
        setFrames(frame.sprites);
        if (frame.lastEvent && frame.newSwaps.length) {
          onSwaps(frame.newSwaps);
          setSwaps(frame.swapCount);
          const { first, second } = frame.lastEvent;
          collisionStatus =
            "Blocks swapped: " +
            programs.find((s) => s.id === first)?.name +
            " ↔ " +
            programs.find((s) => s.id === second)?.name;
          setStatus(collisionStatus);
        }
        if (frame.active) {
          animation.current = requestAnimationFrame(redraw);
        } else {
          animation.current = null;
          setRunning(false);
          setStatus(collisionStatus || "Playback finished");
        }
      };
      animation.current = requestAnimationFrame(redraw);
    } catch (cause) {
      setStatus("Unable to play");
      setError(
        cause instanceof Error
          ? cause.message
          : "Check the script and try again.",
      );
    }
  }

  return {
    frames,
    running,
    status,
    error,
    swaps,
    play,
    stop,
    resetForSprites,
    placeSprite,
  };
}
