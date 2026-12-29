import * as Blockly from "blockly";

export function parseState(json: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function clearTrash(ws: Blockly.WorkspaceSvg): void {
  ws.trashcan?.emptyContents();
  ws.trashcan?.closeFlyout();
}

export function isDeletableSelectedBlock(
  block: unknown,
): block is Blockly.BlockSvg {
  return (
    block instanceof Blockly.BlockSvg &&
    !block.isInFlyout &&
    block.isDeletable()
  );
}

/**
 * Deletes only the currently selected block permanently:
 * - Unplugs any inner statement stack (e.g. Repeat's BODY) so those blocks stay intact.
 * - Heals previous <-> next connections around the removed block.
 */
export function deleteSelectedBlockOnly(
  ws: Blockly.WorkspaceSvg,
  onSaved: (stateJson: string) => void,
): boolean {
  const selected = Blockly.common.getSelected();
  if (!isDeletableSelectedBlock(selected)) {
    clearTrash(ws);
    return false;
  }

  const origin = selected.getRelativeToSurfaceXY();
  const bodyBlock = selected.getInputTargetBlock("BODY");
  if (bodyBlock) {
    bodyBlock.unplug(false);
    if (bodyBlock instanceof Blockly.BlockSvg) {
      bodyBlock.moveTo(
        new Blockly.utils.Coordinate(origin.x + 12, origin.y + 12),
      );
    }
  }

  selected.dispose(true, false);
  clearTrash(ws);
  onSaved(JSON.stringify(Blockly.serialization.workspaces.save(ws)));
  return true;
}

export function attachTrashHandler(
  node: HTMLElement,
  ws: Blockly.WorkspaceSvg,
  compact: boolean,
  onDeleted: (stateJson: string) => void,
): () => void {
  const trashNode = node.querySelector(".blocklyTrash");
  let lastTapAt = 0;
  const handler = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
    if (!compact) {
      clearTrash(ws);
      return;
    }
    const now = Date.now();
    if (now - lastTapAt < 250) return;
    lastTapAt = now;
    deleteSelectedBlockOnly(ws, onDeleted);
  };
  trashNode?.addEventListener("pointerdown", handler, true);
  trashNode?.addEventListener("click", handler, true);
  return () => {
    trashNode?.removeEventListener("pointerdown", handler, true);
    trashNode?.removeEventListener("click", handler, true);
  };
}

export function buildBlocklyStyles(
  compact: boolean,
  hasSelectedBlock: boolean,
): string {
  return `
    .blocklyToolboxDiv {
      background-color: #edf2f5 !important;
      border-bottom: 1px solid #d9e2e6;
    }
    .blocklyTreeRow {
      padding: 6px 10px !important;
      min-height: 36px;
      display: flex;
      align-items: center;
      border-radius: 8px;
      margin: 2px 4px;
    }
    .blocklyTreeLabel {
      font-family: system-ui, -apple-system, sans-serif !important;
      font-size: ${compact ? "13px" : "14px"} !important;
      font-weight: 600 !important;
    }
    .blocklyFlyoutBackground {
      fill: #f1f5f9 !important;
      fill-opacity: 0.96 !important;
    }
    ${
      compact && hasSelectedBlock
        ? `.blocklyTrash {
            filter: drop-shadow(0 0 6px rgba(185, 28, 28, 0.7));
            opacity: 1 !important;
          }`
        : ""
    }
  `;
}
