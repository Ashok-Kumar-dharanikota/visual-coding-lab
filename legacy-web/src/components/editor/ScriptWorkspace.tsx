import { SpriteSwatch } from "../SpriteSwatch.tsx";
import {
  badge,
  eyebrow,
  helper,
  panel,
  panelHead,
  panelTitle,
} from "../styles.ts";
import type { RefObject } from "react";
import type { Sprite } from "../../project/sprites.ts";

type Props = {
  selected: Pick<Sprite, "name" | "color">;
  host: RefObject<HTMLDivElement | null>;
  running: boolean;
};

export function ScriptWorkspace({ selected, host, running }: Props) {
  return (
    <section className={panel} aria-labelledby="editor-title">
      <header className={panelHead}>
        <div>
          <p className={eyebrow}>01 / WRITE</p>
          <h2 id="editor-title" className={panelTitle}>
            Script workspace
          </h2>
        </div>
        <span className={badge}>
          <SpriteSwatch color={selected.color} />
          {selected.name}
        </span>
      </header>
      <p className={helper + " mb-3"}>
        Drag blocks from Motion, Looks, or Control. Snap them together to run in
        order.
      </p>
      <div
        className="w-full overflow-hidden rounded-[11px] border border-lab-workspace-border bg-lab-workspace h-[clamp(380px,59vh,650px)] max-[850px]:h-[clamp(345px,53vh,500px)] inert:opacity-75 [&_.blocklyToolboxDiv]:bg-lab-toolbox!"
        ref={host}
        inert={running}
        aria-label={selected.name + " blocks"}
      />
      <p className={helper + " mt-2.5"}>
        Stacks run top to bottom. Drop a stack inside Repeat to loop it.
      </p>
    </section>
  );
}
