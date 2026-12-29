import type * as Blockly from "blockly";
import { toolbox } from "./definitions.ts";

export function createBlocklyOptions(compact: boolean): Blockly.BlocklyOptions {
  return {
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
  };
}
