"use dom";

import React from "react";
import { buildBlocklyStyles } from "../blockly/workspaceStyles.ts";
import { useBlocklyInstance } from "../hooks/useBlocklyInstance.ts";
import { BlocklyErrorOverlay, BlocklyLockOverlay } from "./BlocklyOverlays.tsx";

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
  const { hostRef, initError, hasSelectedBlock } = useBlocklyInstance({
    spriteId,
    initialStateJson,
    revision,
    visible,
    compact,
    workspaceHeight,
    onStateChange,
    onReady,
  });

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
      {initError ? <BlocklyErrorOverlay message={initError} /> : null}
      {running ? <BlocklyLockOverlay /> : null}
    </div>
  );
}
