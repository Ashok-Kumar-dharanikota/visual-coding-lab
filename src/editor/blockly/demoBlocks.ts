import type { BlockState } from "./types.ts";

export function demoBlocks(steps: number): BlockState {
  return {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: "lab_repeat",
          x: 36,
          y: 45,
          fields: { TIMES: 24 },
          inputs: {
            BODY: { block: { type: "lab_move", fields: { STEPS: steps } } },
          },
          next: {
            block: {
              type: steps > 0 ? "lab_say" : "lab_think",
              fields: {
                TEXT: steps > 0 ? "Swap complete!" : "That changed things.",
                SECONDS: 1.5,
              },
            },
          },
        },
      ],
    },
  };
}
