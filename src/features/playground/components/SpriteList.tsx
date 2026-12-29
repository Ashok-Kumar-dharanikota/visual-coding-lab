import { SpriteSwatch } from "@/shared/components/SpriteSwatch";
import type { SpriteFrame } from "../simulation/types.ts";
import type { Sprite } from "@/features/project/sprites";
import { round as label } from "@/shared/utils/math";
import { Pressable, Text, View } from "@/shared/tw";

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
    <View className="mt-3 border-t border-[#dbe5e2] pt-3">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-base font-bold text-lab-ink">Sprites</Text>
        <Pressable
          onPress={addSprite}
          disabled={running || sprites.length >= 12}
          className={`rounded-lg border border-lab-button bg-white px-3 py-2 active:bg-lab-hover ${
            running || sprites.length >= 12 ? "opacity-55" : ""
          }`}
        >
          <Text className="text-sm font-semibold text-lab-control">
            + Add sprite
          </Text>
        </Pressable>
      </View>

      <View className="my-2.5 flex-row flex-wrap gap-2">
        {sprites.map((sprite) => {
          const isSelected = sprite.id === selected.id;
          return (
            <Pressable
              key={sprite.id}
              onPress={() => select(sprite)}
              accessibilityState={{ selected: isSelected }}
              className={`flex-row items-center gap-1.5 rounded-lg border px-3 py-2 active:bg-lab-hover ${
                isSelected
                  ? "border-[#62958c] bg-[#e1f0ea]"
                  : "border-lab-button bg-white"
              }`}
            >
              <SpriteSwatch color={sprite.color} />
              <Text className="text-sm font-semibold text-lab-control">
                {sprite.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {pose && (
        <Text className="text-xs leading-5 text-lab-secondary">
          {selected.name} · x {label(pose.x)} · y {label(pose.y)} · arrow{" "}
          {label(pose.travelHeading ?? pose.heading)}°
        </Text>
      )}
    </View>
  );
}
