import { Circle, G, Path, Text as SvgText } from "react-native-svg";
import type { Sprite } from "@/features/project/sprites";
import { STAGE } from "../simulation/constants.ts";
import type { SpriteFrame } from "../simulation/types.ts";

type Props = {
  sprite: Sprite;
  frame: SpriteFrame;
  selected: boolean;
};

export function StageSpriteNode({ sprite, frame, selected }: Props) {
  const x = STAGE.width / 2 + frame.x;
  const y = STAGE.height / 2 - frame.y;
  const heading = frame.travelHeading ?? frame.heading;

  return (
    <G x={x} y={y}>
      {selected && (
        <Circle
          r={22}
          stroke={sprite.color}
          strokeWidth={1.5}
          strokeDasharray="3 3"
          fill="none"
        />
      )}
      <G rotation={heading}>
        <Circle
          r={STAGE.radius}
          fill={sprite.color}
          stroke="#ffffff"
          strokeWidth={2}
        />
        <Path d="M0 -10L8 6L0 3L-8 6Z" fill="#ffffff" />
      </G>
      <SvgText
        y={33}
        textAnchor="middle"
        fill="#28434c"
        fontSize={12}
        fontWeight="700"
      >
        {sprite.name}
      </SvgText>
    </G>
  );
}
