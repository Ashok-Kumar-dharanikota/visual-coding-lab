import type { KeyboardEvent, PointerEvent } from "react";
import { STAGE } from "../../domain/playback/constants.ts";
import type { SpriteFrame } from "../../domain/playback/types.ts";
import type { useSpriteDrag } from "../../hooks/useSpriteDrag.ts";
import type { Sprite } from "../../project/sprites.ts";
import { round as label } from "../../utils/math.ts";

type Props = {
  sprite: Sprite;
  frame: SpriteFrame;
  selected: boolean;
  running: boolean;
  drag: ReturnType<typeof useSpriteDrag>;
};

export function StageSprite({ sprite, frame, selected, running, drag }: Props) {
  const x = STAGE.width / 2 + frame.x;
  const y = STAGE.height / 2 - frame.y;
  const heading = frame.travelHeading ?? frame.heading;

  function handlePointerDown(event: PointerEvent<SVGGElement>) {
    drag.start(event, frame.id, frame);
  }

  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    drag.key(event, frame.id, frame);
  }

  return (
    <g
      data-sprite={sprite.name}
      className={
        running
          ? undefined
          : "cursor-grab select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lab-focus"
      }
      role="button"
      aria-label={"Position " + sprite.name}
      aria-disabled={running}
      tabIndex={running ? -1 : 0}
      onPointerDown={handlePointerDown}
      onPointerMove={drag.move}
      onPointerUp={drag.end}
      onPointerCancel={drag.end}
      onLostPointerCapture={drag.end}
      onKeyDown={handleKeyDown}
      transform={"translate(" + x + " " + y + ")"}
    >
      <title>{sprite.name}</title>
      {selected && (
        <circle
          r="21"
          stroke={sprite.color}
          strokeDasharray="3 3"
          fill="none"
        />
      )}
      <g data-direction={label(heading)} transform={"rotate(" + heading + ")"}>
        <circle
          r={STAGE.radius}
          fill={sprite.color}
          stroke="#fff"
          strokeWidth="2"
        />
        <path d="M0 -10L8 6L0 3L-8 6Z" fill="#fff" />
      </g>
      <text
        textAnchor="middle"
        y="33"
        className="fill-[#28434c] stroke-[#f3f9f8] stroke-[3px] text-[12px] font-bold [paint-order:stroke]"
      >
        {sprite.name}
      </text>
    </g>
  );
}
