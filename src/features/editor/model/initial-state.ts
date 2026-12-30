import type { EditorState } from "./types";

export function createInitialEditorState(): EditorState {
  return {
    sprites: [
      {
        id: "sprite-cat",
        name: "Cat",
        x: -80,
        y: 0,
        direction: 90,
        program: [],
      },
      {
        id: "sprite-robot",
        name: "Robot",
        x: 80,
        y: 0,
        direction: 90,
        program: [],
      },
    ],

    activeSpriteId: "sprite-cat",
    selectedCategory: "motion",
  };
}
