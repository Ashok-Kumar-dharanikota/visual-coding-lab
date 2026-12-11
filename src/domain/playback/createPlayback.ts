import { STEP_MS } from "./constants.ts";
import { advance } from "./interpreter.ts";
import { resolveContacts } from "./collisions.ts";
import type { Actor, SpriteFrame, Start, Swap } from "./types.ts";

export function createPlayback(starts: Start[]) {
  const actors: Actor[] = starts.map(({ id, x, y, heading, commands }) => ({
    id,
    pose: { x, y, heading },
    program: {
      cursors: [{ commands, index: 0, repeats: 1 }],
      done: commands.length === 0,
    },
  }));
  let contacts = new Set<string>();
  let elapsed = 0;
  let lastEvent: Swap | undefined;
  let swapCount = 0;

  function frame(newSwaps: Swap[] = []) {
    return {
      sprites: actors.map(
        ({ id, pose, program, travelHeading }): SpriteFrame => ({
          id,
          ...pose,
          travelHeading,
          bubble:
            program.action?.kind === "bubble"
              ? program.action.bubble
              : undefined,
        }),
      ),
      active: actors.some(({ program }) => !program.done),
      swapCount,
      lastEvent,
      newSwaps,
    };
  }

  function tick(delta: number) {
    const newSwaps: Swap[] = [];
    // Clamp long pauses (e.g. a backgrounded tab) so playback does not jump ahead.
    elapsed += Math.min(100, Math.max(0, delta));
    while (elapsed + 1e-8 >= STEP_MS) {
      elapsed -= STEP_MS;
      actors.forEach(advance);
      const next = resolveContacts(actors, contacts);
      contacts = next.contacts;
      newSwaps.push(...next.newSwaps);
      swapCount += next.newSwaps.length;
      lastEvent = next.newSwaps.at(-1) ?? lastEvent;
    }
    return frame(newSwaps);
  }

  return { frame, tick };
}
