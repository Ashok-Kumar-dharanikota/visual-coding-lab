import type { CSSProperties } from "react";
import { useSpriteDrag } from "../../hooks/useSpriteDrag.ts";
import type { Position } from "../../domain/playback/stagePosition.ts";
import { STAGE } from "../../domain/playback/constants.ts";
import type { SpriteFrame } from "../../domain/playback/types.ts";
import type { Sprite } from "../../project/sprites.ts";
import { StageSprite } from "./StageSprite.tsx";

type Props = {
  sprites: Sprite[];
  selectedId: string;
  frames: SpriteFrame[];
  running: boolean;
  placeSprite: (id: string, position: Position) => void;
  selectSprite: (id: string) => void;
};

export function StageCanvas({
  sprites,
  selectedId,
  frames,
  running,
  placeSprite,
  selectSprite,
}: Props) {
  const drag = useSpriteDrag(running, placeSprite, selectSprite);

  function renderSprite(frame: SpriteFrame) {
    const sprite = sprites.find((sprite) => sprite.id === frame.id);
    if (!sprite) return null;

    return (
      <StageSprite
        key={frame.id}
        sprite={sprite}
        frame={frame}
        selected={selectedId === frame.id}
        running={running}
        drag={drag}
      />
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[11px] border border-lab-stage-border">
      <svg
        className="block h-auto w-full touch-none"
        viewBox="0 0 480 360"
        role="group"
        aria-label="Sprite stage"
        aria-describedby="stage-hint"
      >
        <defs>
          <pattern
            id="stage-grid"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="#dce8ec"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="480" height="360" fill="#f3f9f8" />
        <rect width="480" height="360" fill="url(#stage-grid)" />
        <path
          d="M240 0V360 M0 180H480"
          fill="none"
          stroke="#9cb7bc"
          strokeDasharray="4 4"
        />
        <text x="466" y="174" className="fill-[#54727a] text-[11px]">
          x
        </text>
        <text x="247" y="15" className="fill-[#54727a] text-[11px]">
          y
        </text>
        {frames.map(renderSprite)}
      </svg>
      {frames.map((frame) =>
        frame.bubble ? (
          <span
            data-kind={frame.bubble.kind}
            className="pointer-events-none absolute top-(--bubble-y) left-(--bubble-x) z-1 max-w-[45%]
            -translate-x-1/2 -translate-y-[calc(100%+20px)] wrap-anywhere rounded-[10px] border border-lab-bubble-border
            bg-white px-2.25 py-1.5 text-[.8rem] text-lab-bubble-text shadow-[0_2px_8px_#263b481a]
            after:absolute after:left-[calc(50%-4px)] after:-bottom-1.25 after:size-2 after:rotate-45
            after:border-r after:border-b after:border-lab-bubble-border after:bg-white
            data-[kind=think]:rounded-[18px] data-[kind=think]:border-dashed data-[kind=think]:after:-bottom-2.25
            data-[kind=think]:after:rounded-full data-[kind=think]:after:border"
            key={frame.id}
            style={
              {
                "--bubble-x":
                  Math.min(
                    80,
                    Math.max(20, 50 + (frame.x / STAGE.width) * 100),
                  ) + "%",
                "--bubble-y":
                  Math.min(
                    91,
                    Math.max(15, 50 - (frame.y / STAGE.height) * 100),
                  ) + "%",
              } as CSSProperties
            }
          >
            {frame.bubble.text}
          </span>
        ) : null,
      )}
    </div>
  );
}
