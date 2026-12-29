import { useCallback, useRef, useState } from "react";
import { compileState } from "../editor/blockly/compileState.ts";
import type { BlockState } from "../editor/blockly/types.ts";
import type { Position } from "../domain/playback/stagePosition.ts";
import type { Swap } from "../domain/playback/types.ts";
import {
  exchangeScripts,
  restoreScripts,
} from "../project/scriptAssignments.ts";
import { demo, makeSprite } from "../project/sprites.ts";
import type { Sprite } from "../project/sprites.ts";

export function useUniversalProject() {
  const [sprites, setSprites] = useState<Sprite[]>(demo);
  const [selected, setSelected] = useState<Sprite>(demo[0]);
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);
  const [editorStateJson, setEditorStateJson] = useState(() =>
    JSON.stringify(demo[0].saved),
  );

  const snapshots = useRef(
    new Map<string, BlockState>(demo.map((s) => [s.id, s.saved])),
  );
  const beforeSwaps = useRef(new Map<string, BlockState>());
  const nextId = useRef(3);

  const handleStateChange = useCallback(
    async (spriteId: string, stateJson: string) => {
      try {
        const parsed = JSON.parse(stateJson) as BlockState;
        snapshots.current.set(spriteId, parsed);
      } catch {
        // Ignore malformed JSON snapshots.
      }
    },
    [],
  );

  const handleReady = useCallback(async () => {
    setReady(true);
  }, []);

  function syncEditorToSprite(id: string) {
    const state = snapshots.current.get(id) ?? {};
    setEditorStateJson(JSON.stringify(state));
    setRevision((r) => r + 1);
  }

  function select(sprite: Sprite) {
    if (selected.id === sprite.id) return;
    setSelected(sprite);
    syncEditorToSprite(sprite.id);
  }

  function addSprite() {
    const sprite = makeSprite(nextId.current++);
    snapshots.current.set(sprite.id, sprite.saved);
    const next = [...sprites, sprite];
    setSprites(next);
    setSelected(sprite);
    syncEditorToSprite(sprite.id);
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
    return sprites.map((sprite) => ({
      ...sprite,
      commands: compileState(snapshots.current.get(sprite.id) ?? sprite.saved),
    }));
  }

  function swapScripts(events: Swap[]) {
    const changed = exchangeScripts(
      snapshots.current,
      beforeSwaps.current,
      events,
    );
    if (changed.has(selected.id)) {
      syncEditorToSprite(selected.id);
    }
  }

  function resetScripts() {
    const changed = restoreScripts(snapshots.current, beforeSwaps.current);
    if (changed.has(selected.id)) {
      syncEditorToSprite(selected.id);
    }
  }

  return {
    sprites,
    selected,
    ready,
    revision,
    editorStateJson,
    select,
    addSprite,
    setStartPosition,
    compilePrograms,
    swapScripts,
    resetScripts,
    handleStateChange,
    handleReady,
  };
}
