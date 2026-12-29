import { useEffect, useRef, useState } from "react";
import * as Blockly from "blockly";
import { attachTrashHandler } from "../blockly/trashHelpers.ts";
import { createBlocklyOptions } from "../blockly/workspaceConfig.ts";
import { bindWorkspaceEvents } from "../blockly/workspaceEvents.ts";
import { loadWorkspaceState } from "../blockly/workspaceLoader.ts";

interface Options {
  spriteId: string;
  initialStateJson: string;
  revision: number;
  visible: boolean;
  compact: boolean;
  workspaceHeight: number;
  onStateChange: (spriteId: string, stateJson: string) => Promise<void>;
  onReady?: () => Promise<void>;
}

export function useBlocklyInstance({
  spriteId,
  initialStateJson,
  revision,
  visible,
  compact,
  workspaceHeight,
  onStateChange,
  onReady,
}: Options) {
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

  const saveState = (json: string) => {
    void onStateChangeRef.current(activeSpriteRef.current, json);
  };

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;

    let ws: Blockly.WorkspaceSvg;
    try {
      ws = Blockly.inject(node, createBlocklyOptions(compact));
      workspaceRef.current = ws;
      isLoadingRef.current = true;
      loadWorkspaceState(ws, initialStateJson);
      lastRevisionKeyRef.current = `${spriteId}:${revision}`;
    } catch (err) {
      setInitError(err instanceof Error ? err.message : String(err));
      return;
    } finally {
      isLoadingRef.current = false;
    }

    const unbindEvents = bindWorkspaceEvents(ws, {
      isLoading: () => isLoadingRef.current,
      onSelectionChange: setHasSelectedBlock,
      onSave: saveState,
    });
    const detachTrash = attachTrashHandler(node, ws, compact, (json) => {
      setHasSelectedBlock(false);
      saveState(json);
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
    void onReadyRef.current?.();

    return () => {
      cancelAnimationFrame(raf);
      detachTrash();
      unbindEvents();
      resizeObserver?.disconnect();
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
    const key = `${spriteId}:${revision}`;
    if (!ws || lastRevisionKeyRef.current === key) return;
    lastRevisionKeyRef.current = key;

    isLoadingRef.current = true;
    try {
      loadWorkspaceState(ws, initialStateJson, { recenter: true });
      setHasSelectedBlock(false);
    } catch (err) {
      setInitError(err instanceof Error ? err.message : String(err));
    } finally {
      isLoadingRef.current = false;
    }
  }, [spriteId, revision, initialStateJson]);

  return { hostRef, initError, hasSelectedBlock };
}
