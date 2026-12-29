import { View } from "@/shared/tw";

export function SpriteSwatch({ color }: { color: string }) {
  return (
    <View
      className="h-2.5 w-2.5 rounded-full"
      style={{ backgroundColor: color }}
    />
  );
}
