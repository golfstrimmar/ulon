"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ROOT_TAGS,
  ELEMENT_FOLDERS,
  type ElementFolder,
} from "@/app/plaza/components/CanvasArea/lib/elementsManifest";
import { listPresetFoldersAction } from "@/actions/presets.actions";
import ButtonAddImg from "@/app/plaza/components/CanvasArea/components/ButtonAddImg";
import ButtonAddContainer from "@/app/plaza/components/CanvasArea/components/ButtonAddContainer";
import { useAsideCanvas } from "@/app/plaza/components/CanvasArea/components/AsideCanvas/hooks/useAsideCanvas";
import { useAsideFloatingDrag } from "@/app/plaza/components/CanvasArea/components/AsideCanvas/hooks/useAsideFloatingDrag";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  ArrowDownCircleIcon,
  ArrowUpCircleIcon,
} from "@heroicons/react/24/outline";
import ButtonAddSwiper from "@/app/plaza/components/CanvasArea/components/ButtonAddSwiper";
import ButtonAddRange from "@/app/plaza/components/CanvasArea/components/ButtonAddRange";
import ButtonAiSiteBuilder from "@/app/plaza/components/CanvasArea/components/AsideCanvas/ButtonAiSiteBuilder";
import { SectionsExplorer } from "./components/SectionsExplorer";

export default function AsideCanvas() {
  const {
    openFolders,
    hasNodes,
    hasMarker,
    isArmingMarker,
    keepMarkerAfterInsert,
    toggleFolder,
    handleClear,
    handleAppendFromPath,
    triggerUndo,
    triggerRedo,
    triggerCollapseAll,
    handleToggleArmMarker,
    handleRemoveMarker,
    handleToggleKeepMarker,
  } = useAsideCanvas();

  const isAsideFloating = useCanvasStore((s) => s.isAsideFloating);
  const toggleAsideFloating = useCanvasStore((s) => s.toggleAsideFloating);

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"sections" | "elements">(
    "elements",
  );
  const [diskFolders, setDiskFolders] = useState<ElementFolder[]>([]);

  const loadDiskPresets = useCallback(async () => {
    try {
      const res = await listPresetFoldersAction();
      if (res.success && Array.isArray(res.folders)) {
        setDiskFolders(
          res.folders.map((folder) => ({
            name: folder.name,
            items: folder.files.map((file) => ({
              name: file.replace(/\.json$/i, ""),
              path: `/json/${folder.name}/${file}`,
            })),
          })),
        );
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadDiskPresets();
    const handlePresetsUpdated = () => {
      void loadDiskPresets();
    };
    window.addEventListener("plaza-presets-updated", handlePresetsUpdated);
    return () => {
      window.removeEventListener("plaza-presets-updated", handlePresetsUpdated);
    };
  }, [loadDiskPresets]);

  const mergedFolders = useMemo<ElementFolder[]>(() => {
    const map = new Map<string, Map<string, string>>();

    for (const folder of ELEMENT_FOLDERS) {
      const itemsMap = new Map<string, string>();
      for (const item of folder.items) {
        itemsMap.set(item.path, item.name);
      }
      map.set(folder.name, itemsMap);
    }

    for (const folder of diskFolders) {
      const itemsMap = map.get(folder.name) ?? new Map<string, string>();
      for (const item of folder.items) {
        if (!itemsMap.has(item.path)) {
          itemsMap.set(item.path, item.name);
        }
      }
      map.set(folder.name, itemsMap);
    }

    return Array.from(map.entries()).map(([name, itemsMap]) => ({
      name,
      items: Array.from(itemsMap.entries()).map(([path, itemName]) => ({
        name: itemName,
        path,
      })),
    }));
  }, [diskFolders]);

  const {
    asideRef,
    isDragging,
    floatingPos,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
  } = useAsideFloatingDrag(isAsideFloating);

  useEffect(() => {
    setMounted(true);
  }, []);

  const asideContent = (
    <aside
      ref={asideRef}
      style={
        isAsideFloating
          ? {
              left: 0,
              top: 0,
              transform: `translate3d(${floatingPos.x}px, ${floatingPos.y}px, 0)`,
              maxHeight: `calc(100vh - ${floatingPos.y + 12}px)`,
            }
          : undefined
      }
      className={
        isAsideFloating
          ? "fixed z-[45] min-w-56 shrink-0 bg-zinc-900 border border-indigo-500/40 rounded-md p-1.5 flex flex-col justify-between shadow-2xl select-none overflow-hidden will-change-transform"
          : " min-w-56 h-full min-h-[460px] shrink-0 bg-zinc-900 border border-zinc-800 rounded-sm p-1.5 flex flex-col justify-between shadow-xl select-none overflow-hidden"
      }
    >
      {isAsideFloating && (
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          title="Drag panel"
          className="h-5 mb-1 rounded bg-zinc-800 hover:bg-zinc-700 cursor-grab active:cursor-grabbing flex items-center justify-center text-[10px] font-mono text-zinc-300 shrink-0 touch-none select-none"
        >
          ⋮⋮ Tools
        </div>
      )}

      <div className="space-y-2.5 flex-1 overflow-y-auto pr-1 min-h-0 custom-scrollbar">
        <div className="flex gap-2">
          {hasNodes && (
            <div>
              <button
                type="button"
                onClick={handleClear}
                className="red-btn px-1 flex-1"
              >
                Clear
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={toggleAsideFloating}
            title={
              isAsideFloating
                ? "Return panel back to Canvas"
                : "Float panel on top over Preview"
            }
            className={`grey-btn btn flex-1 ${
              isAsideFloating ? "!border-indigo-500/60 !text-indigo-300" : ""
            }`}
          >
            {isAsideFloating ? (
              <ArrowDownCircleIcon className="size-4" />
            ) : (
              <ArrowUpCircleIcon className="size-4" />
            )}
          </button>
        </div>
        {/*генерация ИИ─────🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹──────*/}
        <ButtonAiSiteBuilder />
        {/*Undo Redo─────🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹──────*/}
        <div className="space-y-1 border-b border-zinc-800 pb-2">
          <div className="grid gap-1 grid-cols-[2fr_1fr_2fr]">
            <button
              type="button"
              onClick={triggerUndo}
              className="grey-btn btn"
            >
              <span>↶</span> Undo
            </button>

            <button
              type="button"
              onClick={triggerCollapseAll}
              className="grey-btn btn flex flex-col !gap-0 !p-0 opacity-100 cursor-pointer"
            >
              <i className="text-[8px]">↓</i>
              <i className="text-[8px]">↑</i>
            </button>

            <button
              type="button"
              onClick={triggerRedo}
              className="grey-btn btn"
            >
              <span>↷</span> Redo
            </button>
          </div>
        </div>

        {/* Переключатель вкладок сайдбара─────🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹────── */}
        <div className="grid grid-cols-2 p-0.5 rounded bg-zinc-950 border border-zinc-800 text-[11px] font-mono font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("elements")}
            className={`py-1 rounded flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === "elements"
                ? "bg-zinc-800 text-amber-300 shadow-sm border border-amber-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <span>🧩</span>
            <span>Elements</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("sections")}
            title="Root page blocks: header, main, section, aside, footer, div..."
            className={`py-1 rounded flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === "sections"
                ? "bg-zinc-800 text-emerald-300 shadow-sm border border-emerald-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <span>📂</span>
            <span>Blocks</span>
          </button>
        </div>

        {activeTab === "sections" ? (
          <SectionsExplorer />
        ) : (
          <div className="space-y-2.5">
            <ButtonAddImg />
            <ButtonAddContainer />
            <ButtonAddSwiper />
            <ButtonAddRange />
            {/* 📍 Маркер места вставки */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={hasMarker ? handleRemoveMarker : handleToggleArmMarker}
                title={
                  hasMarker
                    ? "Remove marker from canvas (clicking buttons below replaces the marker)"
                    : isArmingMarker
                      ? "Cancel marker placement (Esc)"
                      : "Place marker: click here, then click any node on the canvas"
                }
                className={`flex-1 px-2 py-1 rounded text-[11px] font-mono font-bold border transition cursor-pointer flex items-center justify-center gap-1 ${
                  hasMarker
                    ? "bg-rose-950/70 border-rose-400 text-rose-200 shadow-[0_0_10px_rgba(251,113,133,0.35)]"
                    : isArmingMarker
                      ? "bg-rose-600 border-rose-300 text-white shadow-[0_0_12px_rgba(244,63,94,0.6)] animate-pulse"
                      : "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 hover:border-rose-400/60 text-zinc-200"
                }`}
              >
                <span>📍</span>
                <span>
                  {hasMarker
                    ? "Marker ON ✕"
                    : isArmingMarker
                      ? "Click node ✕"
                      : "+ Marker"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleKeepMarker}
                title={
                  keepMarkerAfterInsert
                    ? "Pinned: marker stays after insert (insert multiple in a row)"
                    : "One-shot: marker disappears after inserting a node"
                }
                className={`px-1.5 py-1 rounded text-[11px] border transition cursor-pointer ${
                  keepMarkerAfterInsert
                    ? "bg-amber-950/80 border-amber-400 text-amber-200"
                    : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                📌
              </button>
            </div>
            <div className="space-y-1">
              {mergedFolders.map((folder) => {
                const isOpen = openFolders.has(folder.name);
                return (
                  <div key={folder.name} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleFolder(folder.name)}
                      className="admin-btn !justify-between"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span>{isOpen ? "🟢" : "📂"}</span>
                        <span className="font-mono">{folder.name}</span>
                      </span>
                      <span className="text-[12px] text-zinc-500 font-mono">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, y: 0 }}
                          animate={{ height: "auto", opacity: 1, y: 0 }}
                          exit={{ height: 0, opacity: 0, y: 0 }}
                          transition={{ duration: 0.2, ease: "easeInOut" }}
                          className="px-1 py-0.5 space-y-1 border-l border-zinc-800/80 bg-zinc-400"
                        >
                          <div className="flex flex-col gap-1">
                            {folder.items.map((item) => (
                              <button
                                type="button"
                                key={item.path}
                                onClick={() => handleAppendFromPath(item.path)}
                                className="admin-btn"
                              >
                                {item.name}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1 pt-1.5 border-t border-zinc-800">
              <div className="grid grid-cols-2 gap-1">
                {ROOT_TAGS.map((tag) => (
                  <button
                    type="button"
                    key={tag.path}
                    onClick={() => handleAppendFromPath(tag.path)}
                    className="admin-btn !font-bold !text-[11px]"
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );

  if (isAsideFloating && mounted) {
    return createPortal(
      <>
        {isDragging && (
          <div className="fixed inset-0 z-[44] cursor-grabbing select-none" />
        )}
        {asideContent}
      </>,
      document.body,
    );
  }

  return <div className="h-full flex flex-col shrink-0">{asideContent}</div>;
}
