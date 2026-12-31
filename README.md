# Animation Editor — Visual Coding Lab

A block-based visual animation editor built with **Expo**, **React Native**, **React Native Web**, **TypeScript**, **NativeWind**, **React Native Gesture Handler**, and **React Native Reanimated** for desktop browsers, Android, and iOS.

> **Live Demo (Web):** [https://animation-editor.expo.app](https://animation-editor.expo.app)
>
> **Demo Video & Summary PDF (Google Drive):** [Animation Editor - Assignment](https://drive.google.com/drive/folders/1rXF7_IOxKyrYweapHCK7Wn1s9bzkNeJ7)
>
> **EAS Hosting Dashboard:** [https://expo.dev/projects/6b5c306c-341a-4836-aa40-b7d9a4aef7c1/hosting/deployments](https://expo.dev/projects/6b5c306c-341a-4836-aa40-b7d9a4aef7c1/hosting/deployments)
>
> **Repository:** [https://github.com/Ashok-Kumar-dharanikota/visual-coding-lab](https://github.com/Ashok-Kumar-dharanikota/visual-coding-lab)

---

## Demo Video

- **Watch / Download:** [docs/demo/animation-editor-demo.mp4](docs/demo/animation-editor-demo.mp4) *(53s, 1280×720 H.264)*
- **Project Summary PDF:** [docs/Animation-Editor-Summary.pdf](docs/Animation-Editor-Summary.pdf)
- **Public Drive Folder (read-only):** [https://drive.google.com/drive/folders/1rXF7_IOxKyrYweapHCK7Wn1s9bzkNeJ7](https://drive.google.com/drive/folders/1rXF7_IOxKyrYweapHCK7Wn1s9bzkNeJ7)

Covers drag-and-drop palette → workspace, nesting inside `Repeat`, inline editing (`Move 10 → -10`), tap-to-add & remove, independent multi-sprite programs, live collision full-animation swap, sprite dragging on Stage, `+ Sprite`, concurrent Play → Stop → Reset.

---

## Preview

![Animation Editor desktop layout showing Blocks palette, Workspace with nested Repeat and Say blocks, and Stage with Cat and Robot exchanging animations on collision](docs/screenshots/scratch-studio-editor.png)

*Desktop three-panel layout: **Blocks** palette on the left, **Workspace** with editable nested `Repeat` / `Move` / `Say` blocks in the center, and the logical-coordinate **Stage** on the right displaying active speech/thought bubbles and the live collision swap counter (`1 swap`).*

---

## Features

### Visual Block Categories
- **Motion** — `Move N steps`, `Turn N degrees`, `Go to x, y`
- **Looks** — `Say message for N seconds`, `Think message for N seconds`
- **Control** — `Repeat N times` (supports nesting blocks and nested `Repeat` containers)
- **Inline Editing** — Edit numeric and text parameters directly inside workspace blocks (supports negative steps like `-10`, decimals, and typographic minus normalization).

### Drag-and-Drop Workspace
- Drag blocks from the palette into the workspace or tap to add.
- Reorder blocks, drop blocks into `Repeat` containers, move between nested `Repeat`s, and drag back out to root.
- Prevents invalid recursive drops (moving a `Repeat` block inside itself or one of its descendants).
- Live insertion indicator line, targeted drop-zone highlighting, category-colored drag previews, scroll locking during drags, and click-vs-drag protection.
- Mouse dragging on web and long-press touch dragging on mobile.

### Multiple Sprites & Interactive Stage
- Create and select multiple sprites, each with its own independent block program.
- Drag sprites directly on the Stage before playback (`Reset` returns sprites to editable start positions).
- Logical coordinate space (`480×360`, origin `(0, 0)` at center, `+Y` up, `90°` = right, `0°` = up, `-90°` = left, `180°` = down) scaled uniformly across desktop, tablet, and mobile viewports.
- Default sprites both start at `direction: 90°` so `Move +10` moves right (`+X`) and `Move -10` moves left (`-X`).
- Simultaneous multi-sprite execution driven by a single `requestAnimationFrame` clock with **Play**, **Stop**, and **Reset**.

### Collision-Based Animation Swap (Hero Feature)
- Continuously checks sprite pairs each frame using edge-to-edge logical hitboxes and swept segment collision detection (prevents fast or large-step sprites from tunneling through each other).
- Exchanges each colliding sprite's **entire compiled animation from start to end** (all Motion, Looks, and expanded `Repeat` steps + heading), restarting both from step `0` at their collision contact positions.
- Tracks active colliding pairs until they separate to prevent repeated swaps during continuous overlap, and re-arms automatically once separated.
- Highlights colliding sprites with an amber ring, `"Collision! Animations swapped"` badge, and swap counter.

---

## Architecture

```mermaid
flowchart LR
  Palette["BlockPalette"] -->|"tap / drag"| DragCtx["BlockDragProvider<br/>(Gesture Handler)"]
  DragCtx --> Reducer["editorReducer<br/>(Context + useReducer)"]
  Workspace["Workspace & Block"] -->|"edit / reorder / remove"| Reducer
  Reducer -->|"sprites + programs"| Playback["usePlayback<br/>(requestAnimationFrame)"]
  Playback --> Compiler["interpreter.ts<br/>compileProgram"]
  Compiler --> Anim["animation.ts<br/>advanceAllRuntimes"]
  Anim --> Collision["collision.ts<br/>resolveCollisions"]
  Collision --> Stage["Stage & SpriteView<br/>(logicalToScreen)"]
```

```text
src/
├── app/                         # Expo Router routes
│   ├── _layout.tsx              # GestureHandlerRootView + EditorProvider
│   ├── index.tsx                # Main editor screen
│   └── +not-found.tsx           # Fallback route for unknown paths
└── features/editor/
    ├── components/
    │   ├── EditorScreen.tsx     # Responsive desktop/mobile shell
    │   ├── EditorHeader.tsx     # Title, sprite count, + Sprite action
    │   ├── BlockPalette.tsx     # Category tabs and draggable palette blocks
    │   ├── DraggableBlock.tsx   # Shared GestureDetector wrapper
    │   ├── Block.tsx            # Inline editable numeric/text fields
    │   ├── Workspace.tsx        # Drop zones, indicators, nested Repeat UI
    │   ├── Stage.tsx            # Logical canvas, axes, selector, swap badge
    │   ├── Sprite.tsx           # Draggable sprite, rotation, speech bubbles
    │   └── PlaybackControls.tsx # Play / Stop / Reset controls
    ├── hooks/
    │   ├── use-editor.ts        # Editor state actions hook
    │   ├── use-block-drag.tsx   # Cross-platform drag context & bounds tracking
    │   └── use-playback.ts      # rAF loop, collision wiring, cancellation
    ├── logic/                   # Pure engine modules (zero React deps)
    │   ├── coordinates.ts       # Logical↔screen transforms, headings, clamping
    │   ├── interpreter.ts       # Recursive Repeat compiler → flat step queue
    │   ├── animation.ts         # Immutable runtime state & interpolation
    │   ├── collision.ts         # Swept detection, hysteresis, full swap
    │   └── __tests__/           # Unit tests (animation, collision)
    ├── model/
    │   ├── types.ts             # Discriminated unions for blocks & state
    │   ├── initial-state.ts     # Default Cat & Robot sprites
    │   ├── block-definitions.ts # Palette categories & templates
    │   ├── create-block.ts      # Block factory
    │   ├── block-utils.ts       # Display label helpers
    │   ├── block-operations.ts  # Pure recursive insert/remove/move/update
    │   └── __tests__/           # Unit tests (block-operations)
    └── state/
        ├── editor-context.tsx   # React Context provider
        └── editor-reducer.ts    # Pure state reducer
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Expo SDK 58, Expo Router, React Native 0.88, React Native Web |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v3 + NativeWind v4 |
| Gestures & Motion | React Native Gesture Handler + React Native Reanimated |
| State | React Context + `useReducer` (editor), local `usePlayback` rAF state (60fps animation) |
| Testing | Node.js built-in test runner (`node --test`) |
| Web Hosting | EAS Hosting |

---

## Getting Started

```bash
npm install
```

Run on your target platform:

```bash
npm run web      # Desktop / mobile browser
npm run android  # Android emulator or device
npm run ios      # iOS simulator or device
```

### Verification & Tests

```bash
npm test            # Run all unit tests (28 tests across 9 suites)
npx tsc --noEmit    # Strict TypeScript typecheck
npm run lint        # ESLint (Expo + React Compiler rules)
```

### Deploy Web Build (EAS Hosting)

```bash
npx expo export -p web
npx eas-cli@latest deploy --prod
```

---

## Development Notes: My Contributions & AI Assistance

This project was built iteratively with AI used as a coding and verification assistant.

**Designed & Built by Me**
- Modular `src/features/editor/` architecture and Expo Router layout (`src/app/`).
- Core TypeScript data model (discriminated-union blocks, recursive `Repeat`, sprites), `editorReducer`, `EditorContext`, `useEditor`, and recursive `block-operations.ts`.
- Responsive desktop three-panel and mobile stacked layouts (`EditorScreen`, `EditorHeader`, `BlockPalette`, `Workspace`, `Stage`) and layout sizing decisions.
- Initial Gesture Handler + Reanimated drag-and-drop design (`use-block-drag`, `DraggableBlock`).
- Product & QA decisions: full start-to-end animation swap on collision, draggable sprites, negative-step movement debugging, and EAS/GitHub deployment setup.

**Where AI Assisted**
- Debugging Tailwind/NativeWind config paths, web `darkMode: "class"`, SSR hydration mismatch (`useSyncExternalStore`), React Native `0.88` ref types, and React Compiler ESLint rules.
- Completing and refining the `requestAnimationFrame` engine (`coordinates.ts`, `interpreter.ts`, `animation.ts`, `use-playback.ts`), swept continuous collision detection (`collision.ts`), inline parameter inputs (`Block.tsx`), live drop indicator/click-guards, and `+not-found.tsx`.
- Writing the 28 unit tests (`node --test`), recording the demo video with Playwright, and generating the summary PDF, README formatting, and Notion page.

---

## Try the Collision Swap

1. Select **Cat** (starts at `x: -80, y: 0, 90°`) and add:
   - `Repeat 10 → Move 10`
   - `Say "Hello" for 2s`
2. Select **Robot** (starts at `x: 80, y: 0, 90°`) and add:
   - `Repeat 10 → Move -10`
   - `Think "Hmm" for 2s`
3. Press **▶ Play**.
4. Cat and Robot move toward each other, collide once near the center, flash amber with **`Collision! Animations swapped`**, exchange their entire animations from start to end, and execute each other's full movement and Looks sequences (`Robot` says `"Hello"`, `Cat` thinks `"Hmm"`).
5. Press **↺ Reset** to return sprites to their start positions, or drag them anywhere on the Stage to test new starting layouts.
