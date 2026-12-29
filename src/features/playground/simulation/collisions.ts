import { STAGE } from "./constants.ts";
import { showMotion } from "./interpreter.ts";
import type { Actor, Swap } from "./types.ts";

export function resolveContacts(
  actors: Actor[],
  previous: ReadonlySet<string>,
) {
  const newSwaps: Swap[] = [];
  const now = new Set<string>();
  for (let i = 0; i < actors.length; i++) {
    for (let j = i + 1; j < actors.length; j++) {
      const a = actors[i];
      const b = actors[j];
      if (
        Math.hypot(a.pose.x - b.pose.x, a.pose.y - b.pose.y) >
        STAGE.radius * 2
      )
        continue;
      const pair = i + ":" + j;
      now.add(pair);
      if (!previous.has(pair) && !(a.program.done && b.program.done)) {
        // Swap in-flight work without teleporting either sprite.
        [a.program, b.program] = [b.program, a.program];
        showMotion(a);
        showMotion(b);
        newSwaps.push({ first: a.id, second: b.id });
      }
    }
  }
  return { contacts: now, newSwaps };
}
