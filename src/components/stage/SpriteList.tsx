import { SpriteSwatch } from "../SpriteSwatch.tsx";
import { button, helper } from "../styles.ts";
import type { SpriteFrame } from "../../domain/playback/types.ts";
import type { Sprite } from "../../project/sprites.ts";
import { round as label } from "../../utils/math.ts";

type Props = {
  sprites: Sprite[];
  selected: Sprite;
  pose?: SpriteFrame;
  running: boolean;
  select: (sprite: Sprite) => void;
  addSprite: () => void;
};

export function SpriteList({
  sprites,
  selected,
  pose,
  running,
  select,
  addSprite,
}: Props) {
  return (
    <div className="mt-3 border-t border-[#dbe5e2] pt-3">
      <div className="flex items-center justify-between gap-1.75">
        <h3 className="text-base font-bold">Sprites</h3>
        <button
          className={button}
          onClick={addSprite}
          disabled={running || sprites.length >= 12}
        >
          + Add sprite
        </button>
      </div>
      <div className="my-2.25 flex flex-wrap gap-1.75">
        {sprites.map((sprite) => (
          <button
            className={
              button +
              " inline-flex items-center gap-1.5 text-[.84rem] aria-pressed:border-[#62958c] aria-pressed:bg-[#e1f0ea]"
            }
            key={sprite.id}
            onClick={() => select(sprite)}
            aria-pressed={sprite.id === selected.id}
          >
            <SpriteSwatch color={sprite.color} />
            {sprite.name}
          </button>
        ))}
      </div>
      {pose && (
        <p className={helper + " tabular-nums"} data-testid="coordinates">
          {selected.name} · x {label(pose.x)} · y {label(pose.y)} · arrow{" "}
          {label(pose.travelHeading ?? pose.heading)}°
        </p>
      )}
    </div>
  );
}
