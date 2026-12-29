import { STAGE } from "./constants.ts";
import { clamp } from "../../../shared/utils/math.ts";

export type Position = { x: number; y: number };

export function stagePoint(svgPoint: Position): Position {
  return { x: svgPoint.x - STAGE.width / 2, y: STAGE.height / 2 - svgPoint.y };
}

export function boundPosition(position: Position): Position {
  return {
    x: clamp(Math.round(position.x), STAGE.width / 2 - STAGE.radius),
    y: clamp(Math.round(position.y), STAGE.height / 2 - STAGE.radius),
  };
}
