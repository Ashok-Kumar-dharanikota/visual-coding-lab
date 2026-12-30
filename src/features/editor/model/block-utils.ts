import type { Block } from "./types";

export function getBlockLabel(block: Block): string {
  switch (block.type) {
    case "move":
      return `Move ${block.steps} steps`;

    case "turn":
      return `Turn ${block.degrees} degrees`;

    case "goTo":
      return `Go to x: ${block.x}, y: ${block.y}`;

    case "say":
      return `Say ${block.message} for ${block.seconds} seconds`;

    case "think":
      return `Think ${block.message} for ${block.seconds} seconds`;

    case "repeat":
      return `Repeat ${block.count} times`;
  }
}
