# Visual Coding Environment

Think of each sprite as having its own recipe. Snap together blocks like “move 10 steps” or “say hello,” then press **Play** to see each sprite follow its recipe on the stage. If two sprites bump into each other, they trade the instructions they still have left to do, and their block stacks swap in the editor. **Reset stage** gives each sprite back its pre-swap script and returns it to the starting spot you set.

The app uses React and TypeScript for the interface and playback, Blockly for the block editor, Tailwind CSS for the app styling, and Vite for local development and builds.

## Run locally

Use Node.js 22.20 or newer and npm. From the project folder:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. If Windows PowerShell blocks `npm.ps1`, use `npm.cmd` instead of `npm` in these commands.

## Try the collision demo

1. Press **Play**. Pip and Dot move toward each other.
2. When they touch, they trade the instructions they have left to run and move apart. The stage shows the swap count. Select each sprite to inspect its exchanged blocks.
3. Choose **Reset stage**, then **Play** again. Reset restores the scripts from before the swaps and returns the sprites to their starting positions. If you drag a sprite before playing, the new starting position is kept.

### What the workflow looks like

**Before Play:** Pip’s blocks are on the left. Pip and Dot are at their starting spots on the right.

![The editor showing Pip’s blocks and the stage showing both sprites at the start](docs/images/workflow-ready.png)

**After the collision:** The stage reports one swap, the sprites turn away from each other, and the editor shows the exchanged blocks.

![The stage after a collision, with one swap and the exchanged blocks in the editor](docs/images/workflow-collision.png)

## Build your own animation

1. Choose **Add sprite**. The new sprite starts with an empty script.
2. Drag it to a starting position on the stage. You can also focus a sprite and nudge it using the arrow keys; hold Shift to move ten units at a time.
3. With that sprite selected, drag a **Repeat** block from **Control**. Set the count to 3 and snap a **Move** block inside it. Add a **Say** block below Repeat to see a message when the loop finishes.
4. Press **Play** to run every sprite's script together. Choose **Stop** to end playback, or **Reset stage** for a clean replay.

| Toolbox | Blocks                | What they do                                                                                                         |
| ------- | --------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Motion  | Move, Turn, Go to x/y | Move along the current heading, change the heading, or jump to a coordinate. The center is (0, 0); positive y is up. |
| Looks   | Say, Think            | Show a speech or thought bubble for a set number of seconds.                                                         |
| Control | Repeat                | Run the blocks snapped inside it a set number of times. Repeat blocks can be nested.                                 |

## How the app works

1. **Edit.** Each sprite has its own saved block layout for the current session. When you switch sprites, the app saves the current workspace and loads the next sprite's blocks.
2. **Compile.** Play converts each block stack into typed TypeScript commands. Repeat contains a list of commands for its body. The app does not generate or evaluate JavaScript from the blocks.
3. **Run and draw.** The playback engine advances all scripts in the same animation loop. React renders each new frame on the SVG stage: positions, direction arrows, and any active speech or thought bubbles. Arrows show the direction a sprite is actually traveling, which can differ from its heading when Move uses a negative value.
4. **Handle contact.** Each pair can swap once per contact; it must separate before it can swap again. The current run trades only the remaining runtime instructions, without moving the sprites back to their starting positions. Separately, the editor exchanges the full block stacks so the swap is visible. Another Play uses those swapped stacks unless you reset.
5. **Reset.** Reset stops playback, clears the swap count and bubbles, restores the starting positions, and gives each affected sprite back the script it had before its first swap since the last reset.

The app runs in the browser with no backend. Changes are kept while the page is open; reloading brings back the demo.

## Where to look in the code

- [App.tsx](src/App.tsx) connects the editor and stage and wires up the main buttons.
- [components](src/components/) renders the workspace, sprites, stage, and controls.
- [hooks](src/hooks/) connects React to Blockly, handles dragging and playback, and manages each sprite's workspace.
- [editor/blockly](src/editor/blockly/) defines the toolbox and translates blocks into commands.
- [domain/playback](src/domain/playback/) runs commands, updates stage positions, and resolves collisions. It does not depend on React or Blockly.
- [project](src/project/) contains the demo sprites and the rules for swapping and restoring their saved scripts.

## Checks

```sh
npm test
npm run lint
npm run build
```

The tests cover motion, nested repeats, timed bubbles, stage placement, collision swaps, and reset behavior.
