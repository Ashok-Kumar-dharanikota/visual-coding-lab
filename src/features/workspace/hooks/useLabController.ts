import { useState } from "react";
import { useWindowDimensions } from "react-native";
import { useStagePlayback, type Position } from "@/features/playground";
import { useSpriteProject } from "@/features/project";
import type { LabTab } from "../components/TopTabs.tsx";
import { getWorkspaceLayout } from "../utils/layout.ts";

export function useLabController() {
  const { width, height } = useWindowDimensions();
  const { isWide, workspaceHeight } = getWorkspaceLayout(width, height);
  const [activeTab, setActiveTab] = useState<LabTab>("playground");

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

  return {
    layout: {
      isWide,
      workspaceHeight,
      activeTab,
      setActiveTab,
    },
    project,
    playback,
    actions: {
      placeSprite,
      playAllSprites,
      stopPlayback,
      resetStage,
      addSprite,
    },
  };
}
