import { EditorPanel } from "@/features/editor";
import { StagePanel } from "@/features/playground";
import { SafeAreaView, ScrollView, View } from "@/shared/tw";
import { useLabController } from "../hooks/useLabController.ts";
import { MAX_CONTAINER_WIDTH } from "../utils/layout.ts";
import { LabLayout } from "./LabLayout.tsx";
import { WorkspaceHeader } from "./WorkspaceHeader.tsx";

export function VisualCodingLab() {
  const { layout, project, playback, actions } = useLabController();

  const editor = (
    <EditorPanel
      selected={project.selected}
      initialStateJson={project.editorStateJson}
      revision={project.revision}
      running={playback.running}
      visible={layout.isWide || layout.activeTab === "blocks"}
      compact={!layout.isWide}
      onStateChange={project.handleStateChange}
      onReady={project.handleReady}
      workspaceHeight={layout.workspaceHeight}
    />
  );

  const stage = (
    <StagePanel
      sprites={project.sprites}
      selected={project.selected}
      ready={project.ready}
      frames={playback.frames}
      running={playback.running}
      status={playback.status}
      error={playback.error}
      swaps={playback.swaps}
      play={actions.playAllSprites}
      stop={actions.stopPlayback}
      reset={actions.resetStage}
      select={project.select}
      placeSprite={actions.placeSprite}
      addSprite={actions.addSprite}
    />
  );

  return (
    <SafeAreaView className="flex-1 bg-lab-page">
      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-8"
        keyboardShouldPersistTaps="handled"
        scrollEnabled={layout.isWide || layout.activeTab === "playground"}
      >
        <View
          className="w-full self-center"
          style={{ maxWidth: MAX_CONTAINER_WIDTH }}
        >
          <WorkspaceHeader />
          <LabLayout
            isWide={layout.isWide}
            activeTab={layout.activeTab}
            onTabChange={layout.setActiveTab}
            swaps={playback.swaps}
            selectedName={project.selected.name}
            editor={editor}
            stage={stage}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
