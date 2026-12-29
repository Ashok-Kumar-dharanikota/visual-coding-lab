"use dom";

import React, { useEffect, useRef, useState } from "react";
import * as Blockly from "blockly";
import { toolbox } from "../editor/blockly/definitions.ts";

export interface BlocklyEditorProps {
  spriteId: string;
  spriteName: string;
  initialStateJson: string;
  revision: number;
  running: boolean;
  visible?: boolean;
  compact?: boolean;
  workspaceHeight?: number;
  onStateChange: (spriteId: string, stateJson: string) => Promise<void>;
  onReady?: () => Promise<void>;
  dom?: import("expo/dom").DOMProps;
}

function parseState(json: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export default function BlocklyEditor({
  spriteId,
  spriteName,
  initialStateJson,
  revision,
  running,
  visible = true,
  compact = false,
  workspaceHeight = 460,
  onStateChange,
  onReady,
}: BlocklyEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const activeSpriteRef = useRef(spriteId);
  const isLoadingRef = useRef(false);
  const onStateChangeRef = useRef(onStateChange);
  const onReadyRef = useRef(onReady);
  const lastRevisionKeyRef = useRef("");
  const [initError, setInitError] = useState<string | null>(null);
  const [hasSelectedBlock, setHasSelectedBlock] = useState(false);

  activeSpriteRef.current = spriteId;
  onStateChangeRef.current = onStateChange;
  onReadyRef.current = onReady;

  function clearTrash(ws: Blockly.WorkspaceSvg) {
    ws.trashcan?.emptyContents();
    ws.trashcan?.closeFlyout();
  }

  // Inject Blockly once on mount (re-inject if layout orientation changes between compact mobile and desktop).
  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;

    let ws: Blockly.WorkspaceSvg;
    try {
      ws = Blockly.inject(node, {
        toolbox,
        horizontalLayout: compact,
        toolboxPosition: "start",
        renderer: "zelos",
        trashcan: true,
        maxTrashcanContents: 0,
        sounds: false,
        grid: { spacing: 24, length: 2, colour: "#dce4ed", snap: false },
        move: { scrollbars: true, drag: true, wheel: true },
        zoom: {
          controls: true,
          wheel: false,
          pinch: true,
          startScale: compact ? 0.72 : 0.85,
          minScale: 0.4,
          maxScale: 1.5,
        },
      });
    } catch (err) {
      setInitError(err instanceof Error ? err.message : String(err));
      return;
    }

    workspaceRef.current = ws;

    isLoadingRef.current = true;
    try {
      Blockly.serialization.workspaces.load(parseState(initialStateJson), ws, {
        recordUndo: false,
      });
      clearTrash(ws);
      ws.clearUndo();
    } catch (err) {
      setInitError(err instanceof Error ? err.message : String(err));
    } finally {
      isLoadingRef.current = false;
    }
    lastRevisionKeyRef.current = `${spriteId}:${revision}`;

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const handleChange = (event: Blockly.Events.Abstract) => {
      if (event.type === Blockly.Events.SELECTED) {
        const selected = Blockly.common.getSelected();
        setHasSelectedBlock(
          selected instanceof Blockly.BlockSvg &&
            !selected.isInFlyout &&
            selected.isDeletable(),
        );
      }
      if (event.type === Blockly.Events.BLOCK_DELETE) {
        clearTrash(ws);
        setHasSelectedBlock(false);
      }
      if (isLoadingRef.current || event.isUiEvent) return;
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (!workspaceRef.current) return;
        const json = JSON.stringify(
          Blockly.serialization.workspaces.save(workspaceRef.current),
        );
        void onStateChangeRef.current(activeSpriteRef.current, json);
      }, 60);
    };
    ws.addChangeListener(handleChange);

    // On mobile (compact), tapping the bin deletes ONLY the currently selected block permanently
    // (preserving any blocks snapped inside a Repeat's BODY or attached after it).
    // On web (!compact), users drag blocks into the bin (which also deletes permanently via maxTrashcanContents: 0).
    const trashNode = node.querySelector(".blocklyTrash");
    let lastTrashTapAt = 0;
    const handleTrashTap = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      if (!compact) {
        clearTrash(ws);
        return;
      }
      const now = Date.now();
      if (now - lastTrashTapAt < 250) return;
      lastTrashTapAt = now;

      const selected = Blockly.common.getSelected();
      if (
        selected instanceof Blockly.BlockSvg &&
        !selected.isInFlyout &&
        selected.isDeletable()
      ) {
        const origin = selected.getRelativeToSurfaceXY();
        // Detach any inner statement stack (e.g. Repeat's BODY) so deleting the wrapper
        // does not wipe out the blocks inside it.
        const bodyBlock = selected.getInputTargetBlock("BODY");
        if (bodyBlock) {
          bodyBlock.unplug(false);
          if (bodyBlock instanceof Blockly.BlockSvg) {
            bodyBlock.moveTo(
              new Blockly.utils.Coordinate(origin.x + 12, origin.y + 12),
            );
          }
        }
        // Delete only the selected block and heal previous <-> next connections.
        selected.dispose(true, false);
        clearTrash(ws);
        setHasSelectedBlock(false);
        const json = JSON.stringify(Blockly.serialization.workspaces.save(ws));
        void onStateChangeRef.current(activeSpriteRef.current, json);
      } else {
        clearTrash(ws);
      }
    };
    trashNode?.addEventListener("pointerdown", handleTrashTap, true);
    trashNode?.addEventListener("click", handleTrashTap, true);

    const relayout = () => {
      Blockly.svgResize(ws);
      ws.scrollCenter();
    };
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => Blockly.svgResize(ws))
        : null;
    resizeObserver?.observe(node);
    const raf = requestAnimationFrame(relayout);

    if (onReadyRef.current) {
      void onReadyRef.current();
    }

    return () => {
      cancelAnimationFrame(raf);
      if (debounceTimer) clearTimeout(debounceTimer);
      trashNode?.removeEventListener("pointerdown", handleTrashTap, true);
      trashNode?.removeEventListener("click", handleTrashTap, true);
      resizeObserver?.disconnect();
      ws.removeChangeListener(handleChange);
      ws.dispose();
      if (workspaceRef.current === ws) {
        workspaceRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  // Re-measure and re-center Blockly whenever the tab becomes visible or height changes.
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws || !visible) return;
    const raf = requestAnimationFrame(() => {
      Blockly.svgResize(ws);
      ws.scrollCenter();
    });
    return () => cancelAnimationFrame(raf);
  }, [visible, workspaceHeight]);

  // Reload workspace when the active sprite or revision changes (switch, swap, reset).
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const key = `${spriteId}:${revision}`;
    if (lastRevisionKeyRef.current === key) return;
    lastRevisionKeyRef.current = key;

    isLoadingRef.current = true;
    try {
      Blockly.serialization.workspaces.load(parseState(initialStateJson), ws, {
        recordUndo: false,
      });
      clearTrash(ws);
      ws.clearUndo();
      setHasSelectedBlock(false);
      Blockly.svgResize(ws);
      ws.scrollCenter();
    } catch (err) {
      setInitError(err instanceof Error ? err.message : String(err));
    } finally {
      isLoadingRef.current = false;
    }
  }, [spriteId, revision, initialStateJson]);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: workspaceHeight,
        margin: 0,
        padding: 0,
        overflow: "hidden",
        backgroundColor: "#f8fafc",
        boxSizing: "border-box",
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
    >
      <style>{`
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
      `}</style>
      <div
        ref={hostRef}
        aria-label={`${spriteName} blocks`}
        style={{
          position: "absolute",
          inset: 0,
          touchAction: "none",
        }}
      />
      {initError ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: 16,
            backgroundColor: "#fef2f2",
            color: "#991b1b",
            fontFamily: "system-ui, sans-serif",
            fontSize: 13,
            zIndex: 200,
          }}
        >
          <strong>Blockly failed to initialize:</strong>
          <div>{initError}</div>
        </div>
      ) : null}
      {running ? (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(248, 250, 252, 0.42)",
            cursor: "not-allowed",
            zIndex: 100,
          }}
        />
      ) : null}
    </div>
  );
}
