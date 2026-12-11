import { useRef, useState } from "react";
import { compileSaved } from "../editor/blockly/compileWorkspace.ts";
import type { Position } from "../domain/playback/stagePosition.ts";
import type { BlockState } from "../editor/blockly/types.ts";
import {
  exchangeScripts,
  restoreScripts,
} from "../project/scriptAssignments.ts";
import type { Swap } from "../domain/playback/types.ts";
import { demo, makeSprite } from "../project/sprites.ts";
import type { Sprite } from "../project/sprites.ts";
import { useBlocklyWorkspace } from "./useBlocklyWorkspace.ts";

export function useSpriteProject() {
  const [sprites, setSprites] = useState(demo);
  const [selected, setSelected] = useState(demo[0]);
  const snapshots = useRef(new Map(demo.map((s) => [s.id, s.saved])));
  const beforeSwaps = useRef(new Map<string, BlockState>());
  const nextId = useRef(3);
  const editor = useBlocklyWorkspace(selected, snapshots);

  function select(sprite: Sprite) {
    if (selected.id === sprite.id) return;
    editor.saveSelected();
    setSelected(sprite);
  }

  function addSprite() {
    editor.saveSelected();
    const sprite = makeSprite(nextId.current++);
    snapshots.current.set(sprite.id, sprite.saved);
    const next = [...sprites, sprite];
    setSprites(next);
    setSelected(sprite);
    return next;
  }

  function setStartPosition(id: string, position: Position) {
    setSprites((current) =>
      current.map((sprite) =>
        sprite.id === id ? { ...sprite, ...position } : sprite,
      ),
    );
  }

  function compilePrograms() {
    editor.saveSelected();
    return sprites.map((sprite) => ({
      ...sprite,
      commands: compileSaved(snapshots.current.get(sprite.id) ?? sprite.saved),
    }));
  }

  function swapScripts(events: Swap[]) {
    editor.reloadIfActive(
      exchangeScripts(snapshots.current, beforeSwaps.current, events),
    );
  }

  function resetScripts() {
    editor.saveSelected();
    editor.reloadIfActive(
      restoreScripts(snapshots.current, beforeSwaps.current),
    );
  }

  return {
    sprites,
    selected,
    select,
    addSprite,
    setStartPosition,
    compilePrograms,
    swapScripts,
    resetScripts,
    host: editor.host,
    ready: editor.ready,
  };
}
