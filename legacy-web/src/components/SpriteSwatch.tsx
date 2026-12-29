import type { CSSProperties } from "react";

export function SpriteSwatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-2.25 shrink-0 rounded-full bg-(--sprite-color)"
      style={{ "--sprite-color": color } as CSSProperties}
    />
  );
}
