"use client";

import React from "react";
import { getNodeKey } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import { TreeNodeItem } from "./TreeNodeItem";
import { useSectionsExplorer } from "../hooks/useSectionsExplorer";

export function BlocksExplorer() {
  const {
    currentJson,
    activeSectionKey,
    clickedKey,
    hoveredKey,
    collapsedKeys,
    sidebarExpandedKeys,
    draggedSidebarKey,
    dropTargetState,
    setDropTargetState,
    toggleSidebarExpand,
    handleSelectNode,
    toggleCanvasCollapse,
    handleDragStartNode,
    handleDragOverNode,
    handleDragLeaveNode,
    handleDropNode,
    handleDragEndNode,
    handleExpandAllSidebar,
    handleCollapseAllSidebar,
    handleResetIsolation,
  } = useSectionsExplorer();

  if (!currentJson || currentJson.length === 0) {
    return (
      <div className="py-6 px-2 text-center text-xs text-zinc-500 font-mono">
        <div className="text-xl mb-1 opacity-60">📂</div>
        <div>Нет блоков на канвасе</div>
        <div className="text-[10px] text-zinc-600 mt-1">
          Добавьте теги во вкладке «Элементы»
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 font-mono select-none">
      {/* Кнопка "Вся страница" */}
      <button
        type="button"
        onClick={handleResetIsolation}
        className={`w-full px-2 py-1.5 rounded text-[11px] font-bold border transition flex items-center justify-between cursor-pointer ${
          activeSectionKey === null
            ? "bg-emerald-950/70 border-emerald-500 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]"
            : "bg-zinc-800/80 hover:bg-zinc-700/80 border-zinc-700 text-zinc-300"
        }`}
        title="Показать всю простынь (все блоки страницы на канвасе)"
      >
        <span className="flex items-center gap-1.5">
          <span className="text-sm">🌐</span>
          <span>Вся страница</span>
        </span>
        <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-700 text-zinc-400">
          {currentJson.length} блоков
        </span>
      </button>

      {/* Панель быстрого управления: Свернуть / Развернуть */}
      <div className="grid grid-cols-2 gap-1 text-[10px]">
        <button
          type="button"
          onClick={handleCollapseAllSidebar}
          title="Свернуть все папки в сайдбаре"
          className="px-1 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 transition flex items-center justify-center gap-1 cursor-pointer"
        >
          <span>⇲</span>
          <span>Свернуть всё</span>
        </button>

        <button
          type="button"
          onClick={handleExpandAllSidebar}
          title="Развернуть все папки дерева до конца"
          className="px-1 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 transition flex items-center justify-center gap-1 cursor-pointer"
        >
          <span>⇱</span>
          <span>Развернуть</span>
        </button>
      </div>

      {/* Подсказка о перетаскивании */}
      <div className="text-[9px] text-zinc-500 text-center font-sans">
        Потяните строку для смены порядка слоёв
      </div>

      {/* Рекурсивное дерево DOM с DnD */}
      <div className="space-y-0.5 pt-0.5 max-h-[calc(100vh-250px)] overflow-y-auto custom-scrollbar pr-0.5">
        {currentJson.map((rootNode, idx) => (
          <TreeNodeItem
            key={getNodeKey(rootNode) || idx}
            node={rootNode}
            depth={0}
            isRoot={true}
            expandedKeys={sidebarExpandedKeys}
            onToggleExpand={toggleSidebarExpand}
            onSelectNode={handleSelectNode}
            clickedKey={clickedKey}
            hoveredKey={hoveredKey}
            activeSectionKey={activeSectionKey}
            collapsedKeys={collapsedKeys}
            onToggleCanvasCollapse={toggleCanvasCollapse}
            draggedSidebarKey={draggedSidebarKey}
            dropTargetState={dropTargetState}
            onDragStartNode={handleDragStartNode}
            onDragOverNode={handleDragOverNode}
            onDragLeaveNode={handleDragLeaveNode}
            onDropNode={handleDropNode}
            onDragEndNode={handleDragEndNode}
          />
        ))}

        {/* Зона сброса в самый конец страницы */}
        {draggedSidebarKey && currentJson.length > 0 && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const lastKey = getNodeKey(currentJson[currentJson.length - 1]);
              setDropTargetState({ key: lastKey, position: "after" });
            }}
            onDrop={(e) => {
              const lastKey = getNodeKey(currentJson[currentJson.length - 1]);
              void handleDropNode(lastKey, e);
            }}
            className="h-6 my-1 rounded border-2 border-dashed border-emerald-400/80 bg-emerald-500/10 flex items-center justify-center text-[9px] text-emerald-300 font-mono transition-all animate-pulse"
          >
            ⇣ Поместить в самый конец страницы
          </div>
        )}
      </div>
    </div>
  );
}

export const SectionsExplorer = BlocksExplorer;
