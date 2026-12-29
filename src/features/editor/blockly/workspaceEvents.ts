import * as Blockly from "blockly";
import { clearTrash, isDeletableSelectedBlock } from "./trashHelpers.ts";

interface EventCallbacks {
  isLoading: () => boolean;
  onSelectionChange: (hasSelection: boolean) => void;
  onSave: (stateJson: string) => void;
}

export function bindWorkspaceEvents(
  ws: Blockly.WorkspaceSvg,
  callbacks: EventCallbacks,
): () => void {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const listener = (event: Blockly.Events.Abstract) => {
    if (event.type === Blockly.Events.SELECTED) {
      callbacks.onSelectionChange(
        isDeletableSelectedBlock(Blockly.common.getSelected()),
      );
    }
    if (event.type === Blockly.Events.BLOCK_DELETE) {
      clearTrash(ws);
      callbacks.onSelectionChange(false);
    }
    if (callbacks.isLoading() || event.isUiEvent) return;

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const json = JSON.stringify(Blockly.serialization.workspaces.save(ws));
      callbacks.onSave(json);
    }, 60);
  };

  ws.addChangeListener(listener);
  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    ws.removeChangeListener(listener);
  };
}
