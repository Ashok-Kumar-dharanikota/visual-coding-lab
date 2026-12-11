import * as Blockly from "blockly";
import * as english from "blockly/msg/en";

const messages: Record<string, unknown> = { ...english };
const fallback = messages["default"];
if (fallback && typeof fallback === "object") Object.assign(messages, fallback);
const locale: Record<string, string> = {};
for (const [key, value] of Object.entries(messages)) {
  if (typeof value === "string") locale[key] = value;
}
Blockly.setLocale(locale);

const number = (
  name: string,
  value: number,
  min: number,
  max: number,
  precision = 1,
) => ({ type: "field_number", name, value, min, max, precision });
const words = (value: string) => ({
  type: "field_input",
  name: "TEXT",
  text: value,
});
const stack = {
  previousStatement: null,
  nextStatement: null,
  inputsInline: true,
};
const motion = "#285bc4";
const looks = "#7b3cb0";
const control = "#98530b";

const definitions = [
  {
    ...stack,
    type: "lab_move",
    message0: "move %1 steps",
    args0: [number("STEPS", 10, -480, 480)],
    colour: motion,
  },
  {
    ...stack,
    type: "lab_turn",
    message0: "turn %1 degrees",
    args0: [number("DEGREES", 15, -360, 360)],
    colour: motion,
  },
  {
    ...stack,
    type: "lab_goto",
    message0: "go to x: %1 y: %2",
    args0: [number("X", 0, -223, 223), number("Y", 0, -163, 163)],
    colour: motion,
  },
  {
    ...stack,
    type: "lab_say",
    message0: "say %1 for %2 seconds",
    args0: [words("Hello!"), number("SECONDS", 2, 0.1, 30, 0.1)],
    colour: looks,
  },
  {
    ...stack,
    type: "lab_think",
    message0: "think %1 for %2 seconds",
    args0: [words("Hmm."), number("SECONDS", 2, 0.1, 30, 0.1)],
    colour: looks,
  },
  {
    ...stack,
    type: "lab_repeat",
    message0: "repeat %1 times",
    args0: [number("TIMES", 10, 1, 100)],
    message1: "%1",
    args1: [{ type: "input_statement", name: "BODY" }],
    colour: control,
  },
];
Blockly.common.defineBlocksWithJsonArray(
  definitions.filter(({ type }) => !Blockly.Blocks[type]),
);

const category = (name: string, colour: string, types: string[]) => ({
  kind: "category",
  name,
  colour,
  contents: types.map((type) => ({ kind: "block", type })),
});

export const toolbox = {
  kind: "categoryToolbox",
  contents: [
    category("Motion", motion, ["lab_move", "lab_turn", "lab_goto"]),
    category("Looks", looks, ["lab_say", "lab_think"]),
    category("Control", control, ["lab_repeat"]),
  ],
};
