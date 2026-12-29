"use dom";

import React, { useEffect, useRef, useState } from "react";
import * as Blockly from "blockly";
import { toolbox } from "../blockly/definitions.ts";
import {
  attachTrashHandler,
  buildBlocklyStyles,
  clearTrash,
  isDeletableSelectedBlock,
  parseState,
} from "../blockly/workspaceHelpers.ts";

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
        setHasSelectedBlock(
          isDeletableSelectedBlock(Blockly.common.getSelected()),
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

    const detachTrash = attachTrashHandler(node, ws, compact, (json) => {
      setHasSelectedBlock(false);
      void onStateChangeRef.current(activeSpriteRef.current, json);
    });

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => Blockly.svgResize(ws))
        : null;
    resizeObserver?.observe(node);
    const raf = requestAnimationFrame(() => {
      Blockly.svgResize(ws);
      ws.scrollCenter();
    });
    if (onReadyRef.current) void onReadyRef.current();

    return () => {
      cancelAnimationFrame(raf);
      if (debounceTimer) clearTimeout(debounceTimer);
      detachTrash();
      resizeObserver?.disconnect();
      ws.removeChangeListener(handleChange);
      ws.dispose();
      if (workspaceRef.current === ws) workspaceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws || !visible) return;
    const raf = requestAnimationFrame(() => {
      Blockly.svgResize(ws);
      ws.scrollCenter();
    });
    return () => cancelAnimationFrame(raf);
  }, [visible, workspaceHeight]);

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
      <style>{buildBlocklyStyles(compact, hasSelectedBlock)}</style>
      <div
        ref={hostRef}
        aria-label={`${spriteName} blocks`}
        style={{ position: "absolute", inset: 0, touchAction: "none" }}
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
