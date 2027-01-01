"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { useCanvasArea } from "@/app/plaza/components/CanvasArea/hooks/useCanvasArea";
import { useCanvasFloatingWindow } from "@/app/plaza/components/CanvasArea/hooks/useCanvasFloatingWindow";
import { useCanvasSplitPane } from "@/app/plaza/components/CanvasArea/hooks/useCanvasSplitPane";
import { NodeCard } from "@/app/plaza/components/CanvasArea/components/NodeCard";
import { CanvasMarqueeOverlay } from "@/app/plaza/components/CanvasArea/components/CanvasMarqueeOverlay";
import { CanvasDragGhost } from "@/app/plaza/components/CanvasArea/components/CanvasDragGhost";
import { CanvasToolbar } from "@/app/plaza/components/CanvasArea/components/CanvasToolbar";
import {
  CanvasHudToast,
  CanvasStatusBanners,
} from "@/app/plaza/components/CanvasArea/components/CanvasStatusBanners";
import { TopScrollbarPane } from "@/app/plaza/components/CanvasArea/components/TopScrollbarPane";
import AsideCanvas from "@/app/plaza/components/CanvasArea/components/AsideCanvas/AsideCanvas";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  getNodeKey,
  findNodeInTree,
  extractNodesByKeys,
  normalizeSelectedKeys,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import type { HtmlNode } from "@/types/HtmlNode";
import { ProjectManagerModal } from "@/app/plaza/components/ProjectManager/ProjectManagerModal";
import {
  SavePresetModal,
  ModalCanvasThemeSanitize,
} from "@/features/preset-saver";

const ModalNodeProperties = dynamic(
  () => import("./components/ModalNodeProperties"),
  { ssr: false },
);

export function CanvasArea() {
  const currentJson = useCanvasStore((s) => s.currentJson);
  const isSplit = useCanvasStore((s) => s.isSplit);
  const isTemplateMode = useCanvasStore((s) => s.isTemplateMode);
  const templateSlotKeys = useCanvasStore((s) => s.templateSlotKeys);
  const activeCloneSlotKeys = useCanvasStore((s) => s.activeCloneSlotKeys);
  const clearTemplateSlots = useCanvasStore((s) => s.clearTemplateSlots);
  const hudMessage = useCanvasStore((s) => s.hudMessage);
  const clickedKey = useCanvasStore((s) => s.clickedKey);
  const setClickedKey = useCanvasStore((s) => s.setClickedKey);
  const selectedKeys = useCanvasStore((s) => s.selectedKeys);
  const persist = useCanvasStore((s) => s.persist);
  const isAsideFloating = useCanvasStore((s) => s.isAsideFloating);
  const isCanvasFloating = useCanvasStore((s) => s.isCanvasFloating);
  const isArmingMarker = useCanvasStore((s) => s.isArmingMarker);
  const activeSectionKey = useCanvasStore((s) => s.activeSectionKey);
  const setActiveSectionKey = useCanvasStore((s) => s.setActiveSectionKey);

  const isolatedNode = React.useMemo(() => {
    if (!activeSectionKey) return null;
    return findNodeInTree(currentJson, activeSectionKey);
  }, [currentJson, activeSectionKey]);

  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isSavePresetOpen, setIsSavePresetOpen] = useState(false);
  const [isThemeSanitizeOpen, setIsThemeSanitizeOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const { nodesForPreset, presetSelectionLabel } = React.useMemo(() => {
    if (selectedKeys.size > 0) {
      const ordered = normalizeSelectedKeys(currentJson, selectedKeys);
      const extracted = extractNodesByKeys(currentJson, new Set(ordered));
      if (extracted.length > 0) {
        return {
          nodesForPreset: extracted,
          presetSelectionLabel: `Выделено: ${extracted.length}`,
        };
      }
    }
    if (clickedKey) {
      const clicked = findNodeInTree(currentJson, clickedKey);
      if (clicked) {
        return {
          nodesForPreset: [clicked],
          presetSelectionLabel: `<${clicked.tag || "div"}>`,
        };
      }
    }
    if (activeSectionKey && isolatedNode) {
      return {
        nodesForPreset: [isolatedNode],
        presetSelectionLabel: `Секция <${isolatedNode.tag || "section"}>`,
      };
    }
    return {
      nodesForPreset: currentJson,
      presetSelectionLabel: `Весь канвас (${currentJson.length})`,
    };
  }, [currentJson, selectedKeys, clickedKey, activeSectionKey, isolatedNode]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (useCanvasStore.getState().isArmingMarker) {
          useCanvasStore.getState().setArmingMarker(false);
          useCanvasStore.getState().showHud("Marker mode cancelled", "info");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const {
    containerRef,
    leftPaneRef,
    rightPaneRef,
    leftNodes,
    rightNodes,
    handleMarqueePointerDown,
  } = useCanvasArea();

  const {
    workspaceRef,
    graphZoom,
    zoomIn,
    zoomOut,
    resetZoom,
    isInteractingWindow,
    floatingPos,
    floatingSize,
    handleWindowDragStart,
    handleWindowDragMove,
    handleWindowDragEnd,
    handleResizeStart,
    handleResizeMove,
    handleResizeEnd,
  } = useCanvasFloatingWindow(isCanvasFloating);

  const {
    splitRatio,
    isResizingSplit,
    handleSplitPointerDown,
    handleSplitPointerMove,
    handleSplitPointerEnd,
    resetSplitRatio,
  } = useCanvasSplitPane(containerRef);

  const renderNodeList = (nodes: HtmlNode[], panePrefix: string) => (
    <div
      style={{
        transform: `scale(${graphZoom})`,
        transformOrigin: "top left",
      }}
      className="w-max min-w-full flex flex-row flex-nowrap items-start gap-2 p-3"
    >
      {nodes.map((node, index) => (
        <div
          key={`${panePrefix}-${getNodeKey(node) || index}`}
          className="relative flex flex-row items-start shrink-0 px-1.5"
        >
          <NodeCard
            node={node}
            depth={0}
            parentIsRow={true}
            showBeforeGap={true}
            showAfterGap={true}
          />
        </div>
      ))}
    </div>
  );

  const workspaceContent = (
    <div
      ref={workspaceRef}
      style={
        isCanvasFloating
          ? {
              left: 0,
              top: 0,
              width: `${floatingSize.w}px`,
              height: `${floatingSize.h}px`,
              transform: `translate3d(${floatingPos.x}px, ${floatingPos.y}px, 0)`,
            }
          : undefined
      }
      className={
        isCanvasFloating
          ? `plaza-workspace fixed z-[43] bg-zinc-950 border ${
              isArmingMarker
                ? "border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.3)]"
                : "border-indigo-500/40 shadow-2xl"
            } rounded-xl overflow-hidden flex flex-col select-none will-change-transform transition-colors`
          : `plaza-workspace flex-1 min-h-[460px] relative bg-zinc-950 border ${
              isArmingMarker
                ? "border-rose-500/80 shadow-[0_0_25px_rgba(244,63,94,0.25)]"
                : "border-zinc-800 shadow-2xl"
            } rounded-xl overflow-hidden flex flex-col transition-colors`
      }
    >
      <CanvasHudToast hudMessage={hudMessage} />

      <CanvasToolbar
        graphZoom={graphZoom}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetZoom={resetZoom}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenSavePreset={() => setIsSavePresetOpen(true)}
        onOpenThemeSanitize={() => setIsThemeSanitizeOpen(true)}
        onDragStart={handleWindowDragStart}
        onDragMove={handleWindowDragMove}
        onDragEnd={handleWindowDragEnd}
      />

      <CanvasStatusBanners
        activeSectionKey={activeSectionKey}
        isolatedNode={isolatedNode}
        onResetIsolatedSection={() => setActiveSectionKey(null)}
        isArmingMarker={isArmingMarker}
        onCancelArmingMarker={() =>
          useCanvasStore.getState().setArmingMarker(false)
        }
      />

      {/* WORKSPACE PANELS */}
      <div
        ref={containerRef}
        onPointerDown={handleMarqueePointerDown}
        className={`flex-1 flex ${isSplit ? "flex-row" : "flex-col"} overflow-hidden`}
      >
        {/* LEFT PANEL (PANE 1 - MAIN / DONORS) */}
        <div
          ref={leftPaneRef}
          data-pane="left"
          style={isSplit ? { width: `${splitRatio}%` } : undefined}
          className={`${
            isSplit ? "shrink-0 min-w-0" : "flex-1"
          } h-full overflow-hidden flex flex-col`}
        >
          {isSplit && (
            <div className="px-3 py-1 bg-zinc-900/40 text-[11px] font-mono text-zinc-500 border-b border-zinc-800/40 flex justify-between">
              <span>Pane 1 {isTemplateMode ? "(Donors Source)" : ""}</span>
              <span>{leftNodes.length} items</span>
            </div>
          )}
          <TopScrollbarPane>
            {leftNodes.length === 0 ? (
              <div className="h-full flex items-center justify-center text-zinc-600 text-xs font-mono">
                Empty
              </div>
            ) : (
              renderNodeList(leftNodes, "p1")
            )}
          </TopScrollbarPane>
        </div>

        {/* RESIZABLE SPLIT DIVIDER */}
        {isSplit && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-valuenow={Math.round(splitRatio)}
            aria-valuemin={15}
            aria-valuemax={85}
            title="Drag to resize panels (double-click to reset)"
            onPointerDown={handleSplitPointerDown}
            onPointerMove={handleSplitPointerMove}
            onPointerUp={handleSplitPointerEnd}
            onPointerCancel={handleSplitPointerEnd}
            onDoubleClick={resetSplitRatio}
            className={`group w-1.5 shrink-0 h-full cursor-col-resize touch-none select-none flex items-center justify-center border-x transition-colors ${
              isResizingSplit
                ? "bg-indigo-500/40 border-indigo-500/60"
                : "bg-zinc-900/80 border-zinc-800 hover:bg-indigo-500/25 hover:border-indigo-500/40"
            }`}
          >
            <div
              className={`w-0.5 h-8 rounded-full transition-colors ${
                isResizingSplit
                  ? "bg-indigo-400"
                  : "bg-zinc-600 group-hover:bg-indigo-400"
              }`}
            />
          </div>
        )}

        {/* RIGHT PANEL (PANE 2 - PROTOTYPE TEMPLATE) */}
        {isSplit && (
          <div
            ref={rightPaneRef}
            data-pane="right"
            className="flex-1 min-w-0 h-full overflow-hidden flex flex-col bg-zinc-950"
          >
            <div className="px-3 py-1 bg-zinc-900/40 text-[11px] font-mono text-zinc-500 border-b border-zinc-800/40 flex justify-between items-center">
              <span>Pane 2 {isTemplateMode ? "(Template Blueprint)" : ""}</span>
              <div className="flex items-center gap-2">
                {isTemplateMode && (
                  <div className="flex items-center gap-1.5">
                    {templateSlotKeys.length > 0 &&
                      activeCloneSlotKeys.length > 0 && (
                        <span
                          className="text-[10px] text-emerald-400 font-bold"
                          title="Current fill cycle (click remaining donors on the left)"
                        >
                          {templateSlotKeys.length - activeCloneSlotKeys.length}
                          /{templateSlotKeys.length}
                        </span>
                      )}
                    <span className="text-[10px] text-amber-400 font-bold">
                      {templateSlotKeys.length} slot(s)
                    </span>
                    {templateSlotKeys.length > 0 && (
                      <button
                        type="button"
                        onClick={clearTemplateSlots}
                        title="Reset slot numbers"
                        className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-400 hover:text-white text-[9px] leading-none cursor-pointer transition"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )}
                <span>{rightNodes.length} items</span>
              </div>
            </div>

            <TopScrollbarPane>
              {rightNodes.length === 0 ? (
                <div className="w-full h-full border border-dashed border-zinc-800/50 rounded flex items-center justify-center text-xs font-mono text-zinc-700">
                  Drop template prototype nodes here
                </div>
              ) : (
                renderNodeList(rightNodes, "p2")
              )}
            </TopScrollbarPane>
          </div>
        )}
      </div>

      {/* RESIZE HANDLE (when floating) */}
      {isCanvasFloating && (
        <div
          onPointerDown={handleResizeStart}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onPointerCancel={handleResizeEnd}
          title="Resize Canvas window"
          className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize touch-none flex items-end justify-end p-0.5 text-zinc-500 hover:text-indigo-400"
        >
          <span className="text-[10px] leading-none">◢</span>
        </div>
      )}
    </div>
  );

  const isCollapsedEmptyCanvas =
    isAsideFloating && isCanvasFloating && mounted;

  return (
    <div
      className={
        isCollapsedEmptyCanvas
          ? "w-full h-0 min-h-0 flex-none select-none"
          : "w-full flex-1 flex gap-1 select-none min-h-[460px]"
      }
    >
      <AsideCanvas />

      {isCanvasFloating && mounted
        ? createPortal(
            <>
              {isInteractingWindow && (
                <div className="fixed inset-0 z-[42] select-none" />
              )}
              {workspaceContent}
            </>,
            document.body,
          )
        : workspaceContent}

      <ModalNodeProperties
        key={clickedKey || "modal-props"}
        clickedKey={clickedKey}
        currentJson={currentJson}
        persist={persist}
        onClose={() => setClickedKey(null)}
      />
      {isProjectsOpen && (
        <ProjectManagerModal
          isOpen={isProjectsOpen}
          onClose={() => setIsProjectsOpen(false)}
        />
      )}
      <SavePresetModal
        isOpen={isSavePresetOpen}
        onClose={() => setIsSavePresetOpen(false)}
        canvasNodes={nodesForPreset}
        selectionLabel={presetSelectionLabel}
        onSaved={(relativePath) => {
          useCanvasStore
            .getState()
            .showHud(`Пресет сохранён: ${relativePath}`, "success");
        }}
      />
      <ModalCanvasThemeSanitize
        isOpen={isThemeSanitizeOpen}
        onClose={() => setIsThemeSanitizeOpen(false)}
        selectedNodes={nodesForPreset}
        allCanvasNodes={currentJson}
        selectionLabel={presetSelectionLabel}
      />
      <CanvasDragGhost />
      <CanvasMarqueeOverlay />
    </div>
  );
}

export default CanvasArea;
