"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  COMMON_TAGS,
  TEXT_DEFAULT,
} from "@/app/plaza/components/CanvasArea/constants/theme";
import { MonacoPropertiesEditor } from "@/app/plaza/components/CanvasArea/components/MonacoPropertiesEditor/MonacoPropertiesEditor";
import { useModalNodeProperties } from "@/app/plaza/components/CanvasArea/components/ModalNodeProperties/hooks/useModalNodeProperties";
import { useFloatingModalWindow } from "@/app/plaza/components/CanvasArea/hooks/useFloatingModalWindow";

export interface ModalNodePropertiesProps {
  clickedKey: string | null;
  currentJson?: HtmlNode[];
  persist?: (next: HtmlNode[]) => Promise<void>;
  onClose: () => void;
  controller?: ReturnType<typeof useModalNodeProperties>;
}
//  ─────🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹──────
export default function ModalNodeProperties({
  clickedKey,
  currentJson = [],
  persist = async () => {},
  onClose,
  controller: externalController,
}: ModalNodePropertiesProps) {
  const internalController = useModalNodeProperties({
    clickedKey,
    currentJson,
    persist,
  });

  const controller = externalController || internalController;
  const {
    selectedNode,
    editTag,
    editClass,
    editText,
    globalScss,
    globalJs,
    setEditTag,
    setEditClass,
    setEditText,
    handleSaveNodeField,
    handleSaveScriptJs,
    handleAddClassToNode,
    handleClearNodeStyle,
    updateAndPersistScss,
  } = controller;

  // Подсветка выбранного элемента в PreviewArea
  useEffect(() => {
    if (clickedKey && selectedNode) {
      window.dispatchEvent(
        new CustomEvent("plaza-node-selected", {
          detail: {
            source: "modal-properties",
            key: clickedKey,
            tag: selectedNode.tag,
            className: selectedNode.class || "",
            text: selectedNode.text || "",
          },
        }),
      );
    }

    return () => {
      window.dispatchEvent(new CustomEvent("plaza-node-deselected"));
    };
  }, [clickedKey, selectedNode]);

  const isOpen = Boolean(clickedKey && selectedNode);

  const {
    windowRef,
    mounted,
    pos,
    size,
    zIndex,
    bringToFront,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    handleResizeStart,
    handleResizeMove,
    handleResizeEnd,
  } = useFloatingModalWindow({
    isOpen,
    storageKey: "plaza-floating-modal-node-properties",
    minWidth: 360,
    minHeight: 280,
    getDefaultBounds: (vw, vh) => {
      const w = Math.min(540, vw - 24);
      const h = Math.min(620, vh - 80);
      return {
        pos: {
          x: Math.max(12, vw - w - 16),
          y: Math.max(56, vh - h - 16),
        },
        size: { w, h },
      };
    },
  });

  if (!isOpen || !selectedNode || !mounted) return null;

  return createPortal(
    <div
      ref={windowRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        bringToFront();
      }}
      style={{
        left: 0,
        top: 0,
        width: `${size.w}px`,
        height: `${size.h}px`,
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        zIndex,
      }}
      className="fixed bg-zinc-800/95 border border-zinc-700 rounded-lg shadow-[0_12px_40px_rgba(0,0,0,0.75)] backdrop-blur-md flex flex-col overflow-hidden select-none will-change-transform"
    >
      {/* Шапка перетаскивания + кнопка закрытия */}
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
        className="relative shrink-0 flex items-center justify-between px-2 py-1.5 bg-zinc-900/90 border-b border-zinc-700/80 cursor-grab active:cursor-grabbing touch-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onMouseEnter={() => {
              window.dispatchEvent(new CustomEvent("plaza-node-deselected"));
              onClose();
            }}
            className="w-10 h-4.5 shrink-0 rounded-lg bg-red-600 hover:bg-red-500 border-2 border-red-400 text-white text-sm font-bold flex items-center justify-center shadow transition-all cursor-pointer"
          >
            ✕
          </button>
          <span className="text-[11px] font-mono text-zinc-500 tracking-widest">
            Editing
          </span>
          <span className="text-[11px] font-mono text-emerald-300 truncate max-w-[240px]">
            &lt;{selectedNode.tag || "div"}&gt;
            {selectedNode.class ? ` .${selectedNode.class.split(" ")[0]}` : ""}
          </span>
        </div>
        <span className="text-[10px] font-mono text-zinc-500">⋮⋮</span>
      </div>

      <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto custom-scrollbar p-2">
        {/* Выбор тега */}
        <div className="shrink-0 flex items-center gap-2 mt-1">
          <label className="text-[10px] tracking-widest text-zinc-400 block">
            Tag
          </label>
          <div className="flex flex-wrap gap-1">
            {COMMON_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={async () => {
                  setEditTag(t);
                  await handleSaveNodeField("tag", t);
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                  editTag === t
                    ? "bg-indigo-600 border-indigo-400 text-white shadow"
                    : "bg-zinc-800 border-zinc-600 text-zinc-300 hover:border-indigo-500 hover:text-indigo-300"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Классы и Текст */}
        <div className="shrink-0 grid grid-cols-[2fr_1fr] gap-2 items-start">
          <div>
            <label className="text-[10px] tracking-widest text-zinc-400 block">
              Classes
            </label>
            <input
              type="text"
              value={editClass}
              onChange={(e) => setEditClass(e.target.value)}
              onBlur={async (e) => {
                await handleSaveNodeField("class", e.target.value);
              }}
              placeholder="flex items-center gap-2..."
              className="w-full px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-600 text-green-300 text-[14px] placeholder-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition"
            />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <label className="text-[10px] font-mono  tracking-widest text-zinc-400 block">
                Text
              </label>
              {TEXT_DEFAULT.map((item, index) => (
                <button
                  key={index}
                  onClick={async () => {
                    setEditText(item.value);
                    await handleSaveNodeField("text", item.value);
                  }}
                  className="btn grey-btn"
                >
                  {item.key}
                </button>
              ))}
              <button
                className="btn red-btn max-w-[40px] px-1"
                onClick={async () => {
                  setEditText("");
                  await handleSaveNodeField("text", "");
                }}
              >
                clear
              </button>
            </div>
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onBlur={async (e) => {
                await handleSaveNodeField("text", e.target.value);
              }}
              rows={3}
              placeholder="Text content..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-800 border border-zinc-600 text-zinc-100 text-[12px] font-mono placeholder-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition resize-none"
            />
          </div>
        </div>

        {/* Monaco редактор */}
        <div className="flex-1 min-h-[200px] flex flex-col pt-2 border-t border-zinc-800">
          {(() => {
            const classSource =
              editClass !== undefined && editClass !== null
                ? editClass
                : selectedNode.class || "";
            const nodeClasses = classSource
              .split(/\s+/)
              .map((c) => c.trim().replace(/^\./, ""))
              .filter(Boolean);

            return (
              <MonacoPropertiesEditor
                key={selectedNode._key || clickedKey || "editor"}
                nodeKey={selectedNode._key || clickedKey || ""}
                nodeTag={selectedNode.tag || "div"}
                nodeClasses={nodeClasses}
                nodeStyle={selectedNode.style}
                globalScss={globalScss}
                globalJs={globalJs}
                attributesValue={selectedNode.attributes}
                onSaveGlobalScss={updateAndPersistScss}
                onSaveScriptJs={handleSaveScriptJs}
                onSaveAttributes={async (newAttrs) => {
                  await handleSaveNodeField("attributes", newAttrs);
                }}
                onAddClassToNode={handleAddClassToNode}
                onClearNodeStyle={handleClearNodeStyle}
              />
            );
          })()}
        </div>
      </div>

      {/* Ручка изменения размера */}
      <div
        onPointerDown={handleResizeStart}
        onPointerMove={handleResizeMove}
        onPointerUp={handleResizeEnd}
        onPointerCancel={handleResizeEnd}
        title="Resize Properties window"
        className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize touch-none flex items-end justify-end p-0.5 text-zinc-500 hover:text-indigo-400"
      >
        <span className="text-[10px] leading-none">◢</span>
      </div>
    </div>,
    document.body,
  );
}
