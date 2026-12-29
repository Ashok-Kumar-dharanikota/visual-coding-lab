import type { Command } from "../../playground/simulation/types.ts";
import type { BlockState } from "./types.ts";

interface SerializedBlock {
  type?: string;
  enabled?: boolean;
  x?: number;
  y?: number;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: SerializedBlock } | undefined>;
  next?: { block?: SerializedBlock };
}

interface SerializedWorkspace {
  blocks?: {
    blocks?: SerializedBlock[];
  };
}

function readNumber(block: SerializedBlock, field: string): number {
  const raw = block.fields?.[field];
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    const label = (block.type ?? "block").replace(/^lab_/, "");
    throw new Error(`Check the number in the ${label} block.`);
  }
  return value;
}

function compileSequence(
  first: SerializedBlock | undefined,
  depth = 0,
): Command[] {
  if (depth > 30) {
    throw new Error("Try a script with fewer nested repeat blocks.");
  }
  const result: Command[] = [];
  for (let block = first; block; block = block.next?.block) {
    if (block.enabled === false) continue;
    switch (block.type) {
      case "lab_move":
        result.push({ kind: "move", steps: readNumber(block, "STEPS") });
        break;
      case "lab_turn":
        result.push({ kind: "turn", degrees: readNumber(block, "DEGREES") });
        break;
      case "lab_goto":
        result.push({
          kind: "goto",
          x: readNumber(block, "X"),
          y: readNumber(block, "Y"),
        });
        break;
      case "lab_say":
      case "lab_think":
        result.push({
          kind: block.type === "lab_say" ? "say" : "think",
          text: String(block.fields?.TEXT ?? "").slice(0, 150),
          seconds: readNumber(block, "SECONDS"),
        });
        break;
      case "lab_repeat":
        result.push({
          kind: "repeat",
          times: readNumber(block, "TIMES"),
          body: compileSequence(block.inputs?.BODY?.block, depth + 1),
        });
        break;
    }
  }
  return result;
}

/**
 * Pure TypeScript compiler from serialized Blockly JSON state to typed playback
 * commands. Runs identically on Hermes (iOS/Android), web, and Node without
 * instantiating a DOM-dependent Blockly.Workspace.
 */
export function compileState(state: BlockState): Command[] {
  const workspace = state as SerializedWorkspace;
  const topBlocks = Array.isArray(workspace?.blocks?.blocks)
    ? [...workspace.blocks.blocks]
    : [];
  // Match Blockly's getTopBlocks(true) visual reading order (top-to-bottom, left-to-right).
  topBlocks.sort((a, b) => {
    const dy = (a.y ?? 0) - (b.y ?? 0);
    if (Math.abs(dy) > 1e-6) return dy;
    return (a.x ?? 0) - (b.x ?? 0);
  });
  return topBlocks.flatMap((block) => compileSequence(block));
}
