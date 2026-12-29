import type { Swap } from "../playground/simulation/types.ts";
import type { BlockState } from "../editor/blockly/types.ts";

type Scripts = Map<string, BlockState>;

export function exchangeScripts(
  current: Scripts,
  beforeSwaps: Scripts,
  events: Swap[],
) {
  const changed = new Set<string>();
  for (const { first, second } of events) {
    const firstScript = current.get(first) ?? {};
    const secondScript = current.get(second) ?? {};
    if (!beforeSwaps.has(first)) beforeSwaps.set(first, firstScript);
    if (!beforeSwaps.has(second)) beforeSwaps.set(second, secondScript);
    current.set(first, secondScript);
    current.set(second, firstScript);
    changed.add(first);
    changed.add(second);
  }
  return changed;
}

export function restoreScripts(current: Scripts, beforeSwaps: Scripts) {
  const changed = new Set<string>();
  for (const [id, script] of beforeSwaps) {
    current.set(id, script);
    changed.add(id);
  }
  beforeSwaps.clear();
  return changed;
}
