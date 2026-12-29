import * as Blockly from "blockly";
import "./definitions.ts";
import type { BlockState } from "./types.ts";
import type { Command } from "@/features/playground/simulation/types";

export function compileWorkspace(workspace: Blockly.Workspace): Command[] {
  const numeric = (block: Blockly.Block, field: string) => {
    const value = Number(block.getFieldValue(field));
    if (!Number.isFinite(value))
      throw new Error(
        "Check the number in the " + block.type.slice(4) + " block.",
      );
    return value;
  };
  function sequence(first: Blockly.Block | null, depth = 0): Command[] {
    if (depth > 30)
      throw new Error("Try a script with fewer nested repeat blocks.");
    const result: Command[] = [];
    for (let block = first; block; block = block.getNextBlock()) {
      if (!block.isEnabled()) continue;
      switch (block.type) {
        case "lab_move":
          result.push({ kind: "move", steps: numeric(block, "STEPS") });
          break;
        case "lab_turn":
          result.push({ kind: "turn", degrees: numeric(block, "DEGREES") });
          break;
        case "lab_goto":
          result.push({
            kind: "goto",
            x: numeric(block, "X"),
            y: numeric(block, "Y"),
          });
          break;
        case "lab_say":
        case "lab_think":
          result.push({
            kind: block.type === "lab_say" ? "say" : "think",
            text: String(block.getFieldValue("TEXT") ?? "").slice(0, 150),
            seconds: numeric(block, "SECONDS"),
          });
          break;
        case "lab_repeat":
          result.push({
            kind: "repeat",
            times: numeric(block, "TIMES"),
            body: sequence(block.getInputTargetBlock("BODY"), depth + 1),
          });
          break;
      }
    }
    return result;
  }
  return workspace.getTopBlocks(true).flatMap((block) => sequence(block));
}

export function compileSaved(state: BlockState): Command[] {
  const workspace = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(state, workspace);
    return compileWorkspace(workspace);
  } finally {
    workspace.dispose();
  }
}
