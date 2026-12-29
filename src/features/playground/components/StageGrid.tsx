import { Defs, Path, Pattern, Rect, Text as SvgText } from "react-native-svg";
import { STAGE } from "../simulation/constants.ts";

export function StageGrid() {
  return (
    <>
      <Defs>
        <Pattern
          id="stage-grid"
          width={24}
          height={24}
          patternUnits="userSpaceOnUse"
        >
          <Path
            d="M 24 0 L 0 0 0 24"
            fill="none"
            stroke="#dce8ec"
            strokeWidth={1}
          />
        </Pattern>
      </Defs>
      <Rect width={STAGE.width} height={STAGE.height} fill="#f3f9f8" />
      <Rect
        width={STAGE.width}
        height={STAGE.height}
        fill="url(#stage-grid)"
      />
      <Path
        d={`M${STAGE.width / 2} 0V${STAGE.height} M0 ${STAGE.height / 2}H${STAGE.width}`}
        fill="none"
        stroke="#9cb7bc"
        strokeDasharray="4 4"
      />
      <SvgText x={466} y={174} fill="#54727a" fontSize={11}>
        x
      </SvgText>
      <SvgText x={247} y={15} fill="#54727a" fontSize={11}>
        y
      </SvgText>
    </>
  );
}
