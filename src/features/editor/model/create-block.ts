import type { Block } from "./types";

export function createBlock(type: Block["type"], id: string): Block {
  switch (type) {
    case "move":
      return {
        id,
        type,
        steps: 10,
      };

    case "turn":
      return {
        id,
        type,
        degrees: 15,
      };

    case "goTo":
      return {
        id,
        type,
        x: 0,
        y: 0,
      };

    case "say":
      return {
        id,
        type,
        message: "Hello",
        seconds: 2,
      };

    case "think":
      return {
        id,
        type,
        message: "Hmm",
        seconds: 2,
      };

    case "repeat":
      return {
        id,
        type,
        count: 10,
        children: [],
      };
  }
}
