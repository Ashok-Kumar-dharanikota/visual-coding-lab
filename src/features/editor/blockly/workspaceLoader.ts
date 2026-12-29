import * as Blockly from "blockly";
import { clearTrash } from "./trashHelpers.ts";

export function parseState(json: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function loadWorkspaceState(
  ws: Blockly.WorkspaceSvg,
  stateJson: string,
  options?: { recenter?: boolean },
): void {
  Blockly.serialization.workspaces.load(parseState(stateJson), ws, {
    recordUndo: false,
  });
  clearTrash(ws);
  ws.clearUndo();
  if (options?.recenter) {
    Blockly.svgResize(ws);
    ws.scrollCenter();
  }
}
