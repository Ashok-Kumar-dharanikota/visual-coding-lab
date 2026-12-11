import { ScriptWorkspace } from "./components/editor/ScriptWorkspace.tsx";
import { StagePanel } from "./components/stage/StagePanel.tsx";
import { useSpriteProject } from "./hooks/useSpriteProject.ts";
import { useStagePlayback } from "./hooks/useStagePlayback.ts";
import type { Position } from "./domain/playback/stagePosition.ts";

export default function App() {
  const project = useSpriteProject();
  const playback = useStagePlayback(project.sprites);

  function placeSprite(id: string, position: Position) {
    project.setStartPosition(id, position);
    playback.placeSprite(id, position);
  }

  function playAllSprites() {
    playback.play(project.compilePrograms, project.swapScripts);
  }

  function stopPlayback() {
    playback.stop();
  }

  function resetStage() {
    playback.stop(true);
    project.resetScripts();
  }

  function addSprite() {
    const sprites = project.addSprite();
    playback.resetForSprites(sprites);
  }

  return (
    <main className="mx-auto max-w-352.5 p-[clamp(14px,3.5vw,42px)]">
      <h1 className="mb-5 text-3xl font-bold tracking-tight">
        Visual Coding Environment
      </h1>
      <div className="grid items-start gap-4.5 min-[851px]:grid-cols-[minmax(0,1.36fr)_minmax(0,1fr)]">
        <ScriptWorkspace
          selected={project.selected}
          host={project.host}
          running={playback.running}
        />
        <StagePanel
          sprites={project.sprites}
          selected={project.selected}
          ready={project.ready}
          frames={playback.frames}
          running={playback.running}
          status={playback.status}
          error={playback.error}
          swaps={playback.swaps}
          play={playAllSprites}
          stop={stopPlayback}
          reset={resetStage}
          select={project.select}
          placeSprite={placeSprite}
          addSprite={addSprite}
        />
      </div>
      <p className="mt-3.75 text-[.84rem] leading-normal text-[#405954]">
        <strong>Try a collision:</strong> Press Play to run both sample scripts.
        Touching sprites trade what's left to run and exchange their block
        stacks. The arrow follows the direction of travel. Reset stage restores
        the scripts from before the swaps.
      </p>
    </main>
  );
}
