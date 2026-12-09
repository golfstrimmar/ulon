"use client";

import React, { useMemo } from "react";
import type {
  OverlayMetrics,
  WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";
import WireframeListPresetsModal from "../WireframeListPresetsModal";
import { useTracingWireframe } from "./useTracingWireframe";
import { TracingToolbar } from "./components/TracingToolbar";
import { TracingClassModal } from "./components/TracingClassModal";
import { TracingBoxItem } from "./components/TracingBoxItem";
import { TracingListTransformBar } from "./components/TracingListTransformBar";

interface TracingWireframeOverlayProps {
  isActive: boolean;
  onClose: () => void;
  viewportWidth: number | string;
  viewportHeight: number;
  boxes: WireframeBox[];
  setBoxes: React.Dispatch<React.SetStateAction<WireframeBox[]>>;
  selectedBoxId: string | null;
  setSelectedBoxId: React.Dispatch<React.SetStateAction<string | null>>;
  overlayMetrics?: OverlayMetrics;
}

export default function TracingWireframeOverlay({
  isActive,
  onClose,
  viewportWidth,
  viewportHeight,
  boxes,
  setBoxes,
  selectedBoxId,
  setSelectedBoxId,
  overlayMetrics,
}: TracingWireframeOverlayProps) {
  const {
    containerRef,
    mounted,
    useSnap,
    setUseSnap,
    figmaScaleMode,
    setFigmaScaleMode,
    isListModalOpen,
    setIsListModalOpen,
    isAiTracing,
    isClassModalOpen,
    setIsClassModalOpen,
    sectionClassInput,
    setSectionClassInput,
    isCommitting,
    currentBox,
    figmaNodesCount,
    donorNodeByKey,
    ulBoxes,
    configuredUlCount,
    selectedUlBox,
    selectedUlChildrenCount,
    handlePointerDown,
    handlePointerMove,
    finishDrawing,
    handlePointerCancel,
    handleAutoTraceFigma,
    handleAiTraceFigma,
    deleteBox,
    updateBoxTag,
    updateBoxListPreset,
    applyListPresetToAll,
    updateBoxListDirection,
    applyListDirectionToAll,
    toggleBoxFlex,
    detachBoxDonor,
    assignArmedDonorToBox,
    executeCommit,
    handleOpenCommitModal,
    handleClearAll,
    handleExit,
  } = useTracingWireframe({
    viewportWidth,
    boxes,
    setBoxes,
    selectedBoxId,
    setSelectedBoxId,
    overlayMetrics,
    onClose,
  });

  const boxById = useMemo(() => new Map(boxes.map((b) => [b.id, b])), [boxes]);
  const ulById = useMemo(
    () => new Map(ulBoxes.map((u) => [u.id, u])),
    [ulBoxes],
  );

  if (!isActive) return null;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrawing}
      onPointerCancel={handlePointerCancel}
      className="absolute inset-0 z-40 select-none cursor-crosshair overflow-hidden bg-black/40 backdrop-blur-[1px]"
      style={{
        width: viewportWidth,
        minWidth: viewportWidth,
        height: viewportHeight,
        minHeight: viewportHeight,
      }}
    >
      {selectedUlBox && (
        <TracingListTransformBar
          ulBox={selectedUlBox}
          childrenCount={selectedUlChildrenCount}
          onSelectPreset={updateBoxListPreset}
          onSelectDirection={updateBoxListDirection}
          onDissolveUl={(id) => deleteBox(id)}
        />
      )}

      <TracingToolbar
        useSnap={useSnap}
        onToggleSnap={() => setUseSnap((v) => !v)}
        figmaNodesCount={figmaNodesCount}
        isAiTracing={isAiTracing}
        figmaScaleMode={figmaScaleMode}
        onChangeScaleMode={setFigmaScaleMode}
        onAutoTraceFigma={handleAutoTraceFigma}
        onAiTraceFigma={() => void handleAiTraceFigma()}
        ulCount={ulBoxes.length}
        configuredUlCount={configuredUlCount}
        onOpenListModal={() => setIsListModalOpen(true)}
        boxesCount={boxes.length}
        onClearAll={handleClearAll}
        onOpenCommitModal={handleOpenCommitModal}
        onExit={handleExit}
      />

      <WireframeListPresetsModal
        isOpen={isListModalOpen}
        onClose={() => setIsListModalOpen(false)}
        ulBoxes={ulBoxes}
        allBoxes={boxes}
        donorNodeByKey={donorNodeByKey}
        onUpdatePreset={updateBoxListPreset}
        onApplyToAll={applyListPresetToAll}
        onUpdateDirection={updateBoxListDirection}
        onApplyDirectionToAll={applyListDirectionToAll}
        onFocusBox={(boxId) => setSelectedBoxId(boxId)}
        onProceedToCommit={handleOpenCommitModal}
      />

      <TracingClassModal
        isOpen={isClassModalOpen}
        mounted={mounted}
        sectionClassInput={sectionClassInput}
        onChangeInput={setSectionClassInput}
        isCommitting={isCommitting}
        ulCount={ulBoxes.length}
        configuredUlCount={configuredUlCount}
        onOpenListModal={() => {
          setIsClassModalOpen(false);
          setIsListModalOpen(true);
        }}
        onCommit={(cls) => void executeCommit(cls)}
        onClose={() => setIsClassModalOpen(false)}
      />

      {currentBox &&
        (() => {
          const curLeft = Math.min(currentBox.startX, currentBox.curX);
          const curTop = Math.min(currentBox.startY, currentBox.curY);
          const curW = Math.abs(currentBox.curX - currentBox.startX);
          const curH = Math.abs(currentBox.curY - currentBox.startY);

          return (
            <div
              className="absolute border-2 border-dashed border-cyan-400 bg-cyan-500/15 pointer-events-none z-30"
              style={{ left: curLeft, top: curTop, width: curW, height: curH }}
            >
              {curW >= 4 && (
                <div
                  style={{
                    position: "absolute",
                    top: curTop < 24 ? 4 : -22,
                    left: "50%",
                    transform: "translateX(-50%)",
                    pointerEvents: "none",
                  }}
                  className="px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap"
                >
                  {Math.round(curW)}px
                </div>
              )}
              {curH >= 4 && (
                <div
                  style={{
                    position: "absolute",
                    left: curLeft < 44 ? 4 : -6,
                    top: "50%",
                    transform:
                      curLeft < 44
                        ? "translateY(-50%)"
                        : "translate(-100%, -50%)",
                    pointerEvents: "none",
                  }}
                  className="px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap"
                >
                  {Math.round(curH)}px
                </div>
              )}
            </div>
          );
        })()}

      {boxes.map((box) => {
        let parentUlBox: WireframeBox | null = null;
        let curPid = box.parentId;
        const visited = new Set<string>();
        while (curPid && !visited.has(curPid)) {
          visited.add(curPid);
          const foundUl = ulById.get(curPid);
          if (foundUl) {
            parentUlBox = foundUl;
            break;
          }
          curPid = boxById.get(curPid)?.parentId;
        }
        return (
          <TracingBoxItem
            key={box.id}
            box={box}
            isSelected={box.id === selectedBoxId}
            donor={
              box.donorKey ? (donorNodeByKey.get(box.donorKey) ?? null) : null
            }
            parentUlBox={parentUlBox}
            onSelect={() => assignArmedDonorToBox(box.id)}
            onUpdateTag={updateBoxTag}
            onToggleFlex={toggleBoxFlex}
            onDelete={deleteBox}
            onDetachDonor={detachBoxDonor}
          />
        );
      })}
    </div>
  );
}
