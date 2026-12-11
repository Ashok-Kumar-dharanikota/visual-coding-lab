import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import * as Blockly from "blockly";
import { toolbox } from "../editor/blockly/definitions.ts";
import type { BlockState } from "../editor/blockly/types.ts";
import type { Sprite } from "../project/sprites.ts";

export function useBlocklyWorkspace(
  selected: Sprite,
  snapshots: RefObject<Map<string, BlockState>>,
) {
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const workspace = useRef<Blockly.WorkspaceSvg | null>(null);
  const activeEditor = useRef<string | null>(null);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const ws = Blockly.inject(node, {
      toolbox,
      renderer: "zelos",
      trashcan: true,
      sounds: false,
      grid: { spacing: 24, length: 2, colour: "#dce4ed", snap: false },
      move: { scrollbars: true, drag: true, wheel: true },
      zoom: {
        controls: true,
        wheel: false,
        startScale: 0.9,
        minScale: 0.55,
        maxScale: 1.6,
      },
    });
    workspace.current = ws;
    activeEditor.current = selected.id;
    Blockly.serialization.workspaces.load(
      snapshots.current.get(selected.id) ?? selected.saved,
      ws,
    );
    ws.scrollCenter();
    const resize = new ResizeObserver(() => Blockly.svgResize(ws));
    resize.observe(node);
    Blockly.svgResize(ws);
    setReady(true);
    return () => {
      resize.disconnect();
      if (workspace.current === ws) {
        workspace.current = null;
        activeEditor.current = null;
      }
      ws.dispose();
    };
  }, [selected, snapshots]);

  function saveSelected() {
    if (workspace.current) {
      snapshots.current.set(
        selected.id,
        Blockly.serialization.workspaces.save(workspace.current),
      );
    }
  }

  function reloadIfActive(changed: ReadonlySet<string>) {
    const id = activeEditor.current;
    const ws = workspace.current;
    if (!ws || !id || !changed.has(id)) return;
    Blockly.serialization.workspaces.load(snapshots.current.get(id) ?? {}, ws, {
      recordUndo: false,
    });
    ws.clearUndo();
    ws.scrollCenter();
  }

  return { host, ready, saveSelected, reloadIfActive };
}
