import { useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { boundPosition, stagePoint } from "../domain/playback/stagePosition.ts";
import type { Position } from "../domain/playback/stagePosition.ts";

type StagePointer = PointerEvent<SVGGElement>;
type Drag = { pointer: number; id: string; offset: Position };
type MoveSprite = (id: string, position: Position) => void;

function pointerPosition(event: StagePointer) {
  const matrix = event.currentTarget.ownerSVGElement?.getScreenCTM();
  if (!matrix) return;
  return stagePoint(
    new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    ),
  );
}

const arrows: Readonly<Record<string, Position>> = {
  ArrowUp: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: -1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

export function useSpriteDrag(
  disabled: boolean,
  place: MoveSprite,
  select: (id: string) => void,
) {
  const drag = useRef<Drag | null>(null);

  function start(event: StagePointer, id: string, origin: Position) {
    if (disabled || event.button !== 0 || !event.isPrimary || drag.current)
      return;
    const point = pointerPosition(event);
    if (!point) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointer: event.pointerId,
      id,
      offset: { x: origin.x - point.x, y: origin.y - point.y },
    };
    select(id);
  }

  function move(event: StagePointer) {
    const active = drag.current;
    if (disabled || !active || active.pointer !== event.pointerId) return;
    const point = pointerPosition(event);
    if (point)
      place(
        active.id,
        boundPosition({
          x: point.x + active.offset.x,
          y: point.y + active.offset.y,
        }),
      );
  }

  function end(event: StagePointer) {
    if (drag.current?.pointer === event.pointerId) drag.current = null;
  }

  function key(
    event: KeyboardEvent<SVGGElement>,
    id: string,
    origin: Position,
  ) {
    if (disabled) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(id);
      return;
    }
    const direction = arrows[event.key];
    if (!Object.hasOwn(arrows, event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    select(id);
    place(
      id,
      boundPosition({
        x: origin.x + direction.x * step,
        y: origin.y + direction.y * step,
      }),
    );
  }

  return { start, move, end, key };
}
