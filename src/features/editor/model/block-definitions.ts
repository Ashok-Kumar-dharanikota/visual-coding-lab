import { Block, BlockCategory } from "./types";

interface BlockDefinition {
  type: Block["type"];
  category: BlockCategory;
  label: string;
}

export const BLOCK_CATEGORIES = [
  { id: "motion", label: "Motion" },
  { id: "looks", label: "Looks" },
  { id: "control", label: "Control" },
] as const;

export const BLOCK_DEFINITIONS: readonly BlockDefinition[] = [
  {
    type: "move",
    category: "motion",
    label: "Move 10 steps",
  },
  {
    type: "turn",
    category: "motion",
    label: "Turn 15 degrees",
  },
  {
    type: "goTo",
    category: "motion",
    label: "Go to x: 0 y: 0",
  },
  {
    type: "say",
    category: "looks",
    label: "Say Hello for 2 seconds",
  },
  {
    type: "think",
    category: "looks",
    label: "Think Hmm for 2 seconds",
  },
  {
    type: "repeat",
    category: "control",
    label: "Repeat 10 times",
  },
];
