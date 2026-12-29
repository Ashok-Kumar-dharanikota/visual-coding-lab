import React, { useState } from "react";
import { useWindowDimensions } from "react-native";
import { EditorPanel } from "@/components/EditorPanel";
import { StagePanel } from "@/components/StagePanel";
import { TopTabs, type LabTab } from "@/components/TopTabs";
import type { Position } from "@/domain/playback/stagePosition";
import { useUniversalPlayback } from "@/hooks/useUniversalPlayback";
import { useUniversalProject } from "@/hooks/useUniversalProject";
import { SafeAreaView, ScrollView, Text, View } from "@/tw";

export default function VisualCodingLabScreen() {
  const { width, height } = useWindowDimensions();
  const isWide = width >= 851;
  const [activeTab, setActiveTab] = useState<LabTab>("playground");

  const project = useUniversalProject();
  const playback = useUniversalPlayback(project.sprites);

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

  const workspaceHeight = isWide
    ? Math.max(460, Math.min(660, Math.round(height * 0.68)))
    : Math.max(460, Math.min(720, Math.round(height - 235)));

  const editorNode = (
    <EditorPanel
      selected={project.selected}
      initialStateJson={project.editorStateJson}
      revision={project.revision}
      running={playback.running}
      visible={isWide || activeTab === "blocks"}
      compact={!isWide}
      onStateChange={project.handleStateChange}
      onReady={project.handleReady}
      workspaceHeight={workspaceHeight}
    />
  );

  const stageNode = (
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
  );

  return (
    <SafeAreaView className="flex-1 bg-lab-page">
      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-8"
        keyboardShouldPersistTaps="handled"
        scrollEnabled={isWide || activeTab === "playground"}
      >
        <View
          className="w-full self-center"
          style={{ maxWidth: 1410 }}
        >
          <Text className="mb-3 text-2xl font-bold tracking-tight text-lab-ink">
            Visual Coding Environment
          </Text>

          {isWide ? (
            <View className="flex-row items-start gap-4">
              <View style={{ flex: 1.36, minWidth: 0 }}>{editorNode}</View>
              <View style={{ flex: 1, minWidth: 0 }}>{stageNode}</View>
            </View>
          ) : (
            <View>
              <TopTabs
                activeTab={activeTab}
                onChange={setActiveTab}
                swaps={playback.swaps}
                selectedName={project.selected.name}
              />
              {/* Keep both mounted with opacity/zIndex/pointerEvents (not display:none) so Android Fabric keeps the native DomWebView attached. */}
              <View className="relative">
                <View
                  collapsable={false}
                  pointerEvents={activeTab === "playground" ? "auto" : "none"}
                  style={
                    activeTab === "playground"
                      ? { opacity: 1, zIndex: 1 }
                      : {
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          opacity: 0,
                          zIndex: 0,
                        }
                  }
                >
                  {stageNode}
                </View>
                <View
                  collapsable={false}
                  pointerEvents={activeTab === "blocks" ? "auto" : "none"}
                  style={
                    activeTab === "blocks"
                      ? { opacity: 1, zIndex: 1 }
                      : {
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          opacity: 0,
                          zIndex: 0,
                        }
                  }
                >
                  {editorNode}
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
