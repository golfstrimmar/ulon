"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getNodeKey } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  countAllDescendants,
  getNodePresentation,
  type SidebarDropPosition,
} from "../models/sectionsExplorerModel";

export interface TreeNodeItemProps {
  node: HtmlNode;
  depth: number;
  isRoot?: boolean;
  expandedKeys: Set<string>;
  onToggleExpand: (key: string, e: React.MouseEvent) => void;
  onSelectNode: (key: string, isRootNode: boolean) => void;
  clickedKey: string | null;
  hoveredKey: string | null;
  activeSectionKey: string | null;
  collapsedKeys: Set<string>;
  onToggleCanvasCollapse?: (key: string, e: React.MouseEvent) => void;
  draggedSidebarKey: string | null;
  dropTargetState: { key: string; position: SidebarDropPosition } | null;
  onDragStartNode: (key: string, e: React.DragEvent) => void;
  onDragOverNode: (
    key: string,
    hasChildren: boolean,
    e: React.DragEvent,
  ) => void;
  onDragLeaveNode: (key: string, e: React.DragEvent) => void;
  onDropNode: (targetKey: string, e: React.DragEvent) => void;
  onDragEndNode: () => void;
}

export function TreeNodeItem({
  node,
  depth,
  isRoot = false,
  expandedKeys,
  onToggleExpand,
  onSelectNode,
  clickedKey,
  hoveredKey,
  activeSectionKey,
  collapsedKeys,
  onToggleCanvasCollapse,
  draggedSidebarKey,
  dropTargetState,
  onDragStartNode,
  onDragOverNode,
  onDragLeaveNode,
  onDropNode,
  onDragEndNode,
}: TreeNodeItemProps) {
  const nodeKey = getNodeKey(node);
  const childrenList = Array.isArray(node.children) ? node.children : [];
  const hasChildren = childrenList.length > 0;
  const isExpanded = expandedKeys.has(nodeKey);
  const isClicked = clickedKey === nodeKey;
  const isHovered = hoveredKey === nodeKey;
  const isIsolatedOnCanvas = activeSectionKey === nodeKey;
  const isCanvasCollapsed = collapsedKeys.has(nodeKey);
  const totalDescendants = countAllDescendants(node);

  const tag = (node.tag || "div").toLowerCase();
  const { icon, badge } = getNodePresentation(
    tag,
    hasChildren,
    isExpanded,
    isRoot,
  );

  const isBeingDragged = draggedSidebarKey === nodeKey;
  const isCurrentDropTarget = dropTargetState?.key === nodeKey;
  const dropPos = isCurrentDropTarget ? dropTargetState.position : null;

  const mainClass = node.class ? node.class.trim().split(/\s+/)[0] : "";
  const firstWordText = node.text ? node.text.trim().slice(0, 18) : "";

  return (
    <div className="flex flex-col relative">
      {dropPos === "before" && (
        <div className="absolute -top-0.5 left-0 right-0 h-0.5 bg-emerald-400 z-30 pointer-events-none shadow-[0_0_8px_rgba(52,211,153,0.95)] flex items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 -ml-0.5" />
        </div>
      )}

      <div
        draggable={true}
        onDragStart={(e) => onDragStartNode(nodeKey, e)}
        onDragOver={(e) => onDragOverNode(nodeKey, hasChildren, e)}
        onDragLeave={(e) => onDragLeaveNode(nodeKey, e)}
        onDrop={(e) => onDropNode(nodeKey, e)}
        onDragEnd={onDragEndNode}
        onClick={() => onSelectNode(nodeKey, isRoot)}
        style={{ paddingLeft: `${Math.max(2, depth * 10 + 2)}px` }}
        className={`group relative pr-1.5 py-0.5 rounded cursor-pointer text-[11px] flex items-center gap-1 transition ${
          isBeingDragged
            ? "opacity-30 bg-zinc-800"
            : isIsolatedOnCanvas
              ? "bg-emerald-950/90 border border-emerald-500 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.4)]"
              : isClicked
                ? "bg-emerald-950/60 border border-emerald-500/50 text-emerald-200"
                : isHovered
                  ? "bg-zinc-800/90 border border-zinc-700 text-zinc-100"
                  : "border border-transparent hover:bg-zinc-800/60 text-zinc-300"
        } ${dropPos === "inside" ? "outline-2 outline-emerald-400 bg-emerald-500/20" : ""}`}
        title={`<${tag}> ${node.class || ""}\nЗажмите для перетаскивания (DnD)\nКлик — изолировать и показать на канвасе`}
      >
        <span
          title="Потяните для изменения порядка или структуры"
          className="opacity-0 group-hover:opacity-70 hover:!opacity-100 cursor-grab active:cursor-grabbing text-[9px] text-zinc-500 font-mono select-none px-0.5 shrink-0"
        >
          ⋮⋮
        </span>

        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => onToggleExpand(nodeKey, e)}
            className="w-3.5 h-3.5 flex items-center justify-center text-[9px] text-zinc-400 hover:text-white shrink-0 cursor-pointer"
          >
            {isExpanded ? "▼" : "▶"}
          </button>
        ) : (
          <span className="w-3.5 h-3.5 flex items-center justify-center text-[8px] text-zinc-600 shrink-0">
            •
          </span>
        )}

        <span className="text-xs shrink-0">{icon}</span>

        <span
          className={`px-1 py-0.2 rounded text-[9px] font-bold border shrink-0 ${badge}`}
        >
          {tag}
        </span>

        {mainClass ? (
          <span className="truncate flex-1 text-zinc-300 font-sans text-[10px]">
            .{mainClass}
          </span>
        ) : firstWordText ? (
          <span className="truncate flex-1 text-zinc-400 italic text-[10px]">
            &quot;{firstWordText}&quot;
          </span>
        ) : (
          <span className="truncate flex-1 text-zinc-500 text-[10px]">
            {isRoot ? `#${nodeKey.slice(-4)}` : ""}
          </span>
        )}

        {isIsolatedOnCanvas && (
          <span className="px-1 py-0.2 rounded bg-emerald-500/30 border border-emerald-400/60 text-emerald-300 text-[8px] font-bold shrink-0">
            🎯 на канвасе
          </span>
        )}

        {isRoot && hasChildren && onToggleCanvasCollapse && (
          <button
            type="button"
            onClick={(e) => onToggleCanvasCollapse(nodeKey, e)}
            title={
              isCanvasCollapsed
                ? "Свёрнут на канвасе — клик для разворачивания"
                : "Развёрнут на канвасе — клик для сворачивания"
            }
            className={`px-1 py-0.2 rounded text-[8px] border transition shrink-0 ${
              isCanvasCollapsed
                ? "bg-amber-950/60 border-amber-500/50 text-amber-300"
                : "bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {isCanvasCollapsed ? "⊟ 90px" : "⊞"}
          </button>
        )}

        {hasChildren && totalDescendants > 0 && (
          <span
            className="text-[9px] text-zinc-500 shrink-0 font-mono"
            title={`Всего вложенных элементов: ${totalDescendants}`}
          >
            {totalDescendants}
          </span>
        )}
      </div>

      {dropPos === "after" && (
        <div className="absolute -bottom-0.5 left-0 right-0 h-0.5 bg-emerald-400 z-30 pointer-events-none shadow-[0_0_8px_rgba(52,211,153,0.95)] flex items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 -ml-0.5" />
        </div>
      )}

      <AnimatePresence>
        {isExpanded && hasChildren && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="flex flex-col relative border-l border-zinc-800/70 ml-2.5 my-0.5"
          >
            {childrenList.map((child: HtmlNode, cIdx: number) => (
              <TreeNodeItem
                key={getNodeKey(child) || cIdx}
                node={child}
                depth={depth + 1}
                isRoot={false}
                expandedKeys={expandedKeys}
                onToggleExpand={onToggleExpand}
                onSelectNode={onSelectNode}
                clickedKey={clickedKey}
                hoveredKey={hoveredKey}
                activeSectionKey={activeSectionKey}
                collapsedKeys={collapsedKeys}
                draggedSidebarKey={draggedSidebarKey}
                dropTargetState={dropTargetState}
                onDragStartNode={onDragStartNode}
                onDragOverNode={onDragOverNode}
                onDragLeaveNode={onDragLeaveNode}
                onDropNode={onDropNode}
                onDragEndNode={onDragEndNode}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
