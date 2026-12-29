import React from "react";

export function BlocklyErrorOverlay({ message }: { message: string }) {
  return (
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
      <div>{message}</div>
    </div>
  );
}

export function BlocklyLockOverlay() {
  return (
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
  );
}
