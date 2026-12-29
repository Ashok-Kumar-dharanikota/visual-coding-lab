import {
  badge,
  button,
  eyebrow,
  panel,
  panelHead,
  panelTitle,
  primaryButton,
} from "../styles.ts";
import type { Position } from "../../domain/playback/stagePosition.ts";
import type { SpriteFrame } from "../../domain/playback/types.ts";
import type { Sprite } from "../../project/sprites.ts";
import { StageCanvas } from "./StageCanvas.tsx";
import { SpriteList } from "./SpriteList.tsx";

type Props = {
  sprites: Sprite[];
  frames: SpriteFrame[];
  selected: Sprite;
  ready: boolean;
  running: boolean;
  status: string;
  error: string;
  swaps: number;
  placeSprite: (id: string, position: Position) => void;
  play: () => void;
  stop: () => void;
  reset: () => void;
  addSprite: () => void;
  select: (sprite: Sprite) => void;
};

export function StagePanel({
  sprites,
  frames,
  selected,
  ready,
  running,
  status,
  error,
  swaps,
  play,
  stop,
  reset,
  addSprite,
  select,
  placeSprite,
}: Props) {
  const pose = frames.find((frame) => frame.id === selected.id);

  function selectSpriteById(id: string) {
    const sprite = sprites.find((sprite) => sprite.id === id);
    if (sprite) select(sprite);
  }

  return (
    <section className={panel} aria-labelledby="stage-title">
      <header className={panelHead}>
        <div>
          <p className={eyebrow}>02 / RUN</p>
          <h2 id="stage-title" className={panelTitle}>
            Stage
          </h2>
        </div>
        <span className={badge} data-testid="swap-count">
          {swaps} {swaps === 1 ? "swap" : "swaps"}
        </span>
      </header>
      <StageCanvas
        sprites={sprites}
        selectedId={selected.id}
        frames={frames}
        running={running}
        placeSprite={placeSprite}
        selectSprite={selectSpriteById}
      />
      <p className="mt-1.75 text-[.8rem] text-lab-secondary" id="stage-hint">
        Drag sprites before Play to set their starting positions.
      </p>
      <div className="flex flex-wrap gap-1.75 pt-3">
        <button
          className={primaryButton}
          onClick={play}
          disabled={running || !ready}
        >
          <span aria-hidden="true" className="mr-1">
            ▶
          </span>{" "}
          Play
        </button>
        <button className={button} onClick={stop} disabled={!running}>
          Stop
        </button>
        <button
          className={button}
          onClick={reset}
          title="Restore starting positions and the scripts from before the swaps"
        >
          Reset stage
        </button>
      </div>
      <p
        className="mt-2.25 min-h-5 text-[.85rem] font-semibold text-[#285950]"
        role="status"
      >
        {status}
      </p>
      {error && (
        <p className="mt-1.5 text-[#8b2a23]" role="alert">
          {error}
        </p>
      )}
      <SpriteList
        sprites={sprites}
        selected={selected}
        pose={pose}
        running={running}
        addSprite={addSprite}
        select={select}
      />
    </section>
  );
}
