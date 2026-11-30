"use client";

import React, { useState, useCallback, useRef } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  getNodeKey,
  findRootAncestorKey,
  moveNodesGroup,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import type { HtmlNode } from "@/types/HtmlNode";
import { motion, AnimatePresence } from "framer-motion";

function countAllDescendants(node: HtmlNode): number {
  if (!Array.isArray(node.children) || node.children.length === 0) return 0;
  let count = node.children.length;
  for (const child of node.children) {
    count += countAllDescendants(child);
  }
  return count;
}

function collectAllKeysWithChildren(nodes: HtmlNode[]): string[] {
  const keys: string[] = [];
  function walk(list: HtmlNode[]) {
    for (const node of list) {
      const k = getNodeKey(node);
      if (Array.isArray(node.children) && node.children.length > 0) {
        if (k) keys.push(k);
        walk(node.children);
      }
    }
  }
  walk(nodes);
  return keys;
}

function getNodePresentation(
  rawTag: string,
  hasChildren: boolean,
  isExpanded: boolean,
  isRoot: boolean,
): { icon: string; badge: string } {
  const t = (rawTag || "div").toLowerCase();

  if (isRoot) {
    switch (t) {
      case "header":
        return {
          icon: "🔝",
          badge: "bg-amber-500/15 text-amber-300 border-amber-500/40",
        };
      case "nav":
        return {
          icon: "🧭",
          badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/40",
        };
      case "main":
        return {
          icon: "🏛️",
          badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
        };
      case "section":
        return {
          icon: isExpanded ? "📂" : "📁",
          badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
        };
      case "aside":
        return {
          icon: "📑",
          badge: "bg-purple-500/15 text-purple-300 border-purple-500/40",
        };
      case "footer":
        return {
          icon: "🔻",
          badge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/40",
        };
      case "article":
        return {
          icon: "📄",
          badge: "bg-teal-500/15 text-teal-300 border-teal-500/40",
        };
      case "form":
        return {
          icon: "📝",
          badge: "bg-orange-500/15 text-orange-300 border-orange-500/40",
        };
      case "div":
        return {
          icon: isExpanded ? "📂" : "📁",
          badge: "bg-sky-500/15 text-sky-300 border-sky-500/40",
        };
    }
  }

  // Дочерние контейнеры
  if (hasChildren) {
    return {
      icon: isExpanded ? "📂" : "📁",
      badge: "bg-zinc-800 text-zinc-300 border-zinc-700",
    };
  }

  // Листовые теги
  switch (t) {
    case "img":
      return {
        icon: "🖼️",
        badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
      };
    case "svg":
    case "path":
      return {
        icon: "🎨",
        badge: "bg-violet-500/15 text-violet-300 border-violet-500/30",
      };
    case "a":
      return {
        icon: "🔗",
        badge: "bg-blue-500/15 text-blue-300 border-blue-500/30",
      };
    case "button":
      return {
        icon: "🔘",
        badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
      };
    case "input":
    case "textarea":
    case "select":
      return {
        icon: "✏️",
        badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      };
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6":
      return {
        icon: "🏷️",
        badge: "bg-pink-500/15 text-pink-300 border-pink-500/30",
      };
    case "p":
    case "span":
    case "b":
    case "strong":
    case "i":
    case "em":
      return {
        icon: "📄",
        badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60",
      };
    default:
      return {
        icon: "▫️",
        badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60",
      };
  }
}

export type SidebarDropPosition = "before" | "after" | "inside";

interface TreeNodeItemProps {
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

  // 🚀 DnD в сайдбаре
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

function TreeNodeItem({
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
      {/* Линия вставки СВЕРХУ (before) */}
      {dropPos === "before" && (
        <div className="absolute -top-0.5 left-0 right-0 h-0.5 bg-emerald-400 z-30 pointer-events-none shadow-[0_0_8px_rgba(52,211,153,0.95)] flex items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 -ml-0.5" />
        </div>
      )}

      {/* Строка ноды */}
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
        {/* Ручка захвата для DnD */}
        <span
          title="Потяните для изменения порядка или структуры"
          className="opacity-0 group-hover:opacity-70 hover:!opacity-100 cursor-grab active:cursor-grabbing text-[9px] text-zinc-500 font-mono select-none px-0.5 shrink-0"
        >
          ⋮⋮
        </span>

        {/* Стрелочка папки */}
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

        {/* Иконка */}
        <span className="text-xs shrink-0">{icon}</span>

        {/* Тег */}
        <span
          className={`px-1 py-0.2 rounded text-[9px] font-bold border shrink-0 ${badge}`}
        >
          {tag}
        </span>

        {/* Класс или текст */}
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

        {/* Бейдж изолированности на канвасе */}
        {isIsolatedOnCanvas && (
          <span className="px-1 py-0.2 rounded bg-emerald-500/30 border border-emerald-400/60 text-emerald-300 text-[8px] font-bold shrink-0">
            🎯 на канвасе
          </span>
        )}

        {/* Для корневых нод: кнопка сворачивания на канвасе */}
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

        {/* Счётчик потомков */}
        {hasChildren && totalDescendants > 0 && (
          <span
            className="text-[9px] text-zinc-500 shrink-0 font-mono"
            title={`Всего вложенных элементов: ${totalDescendants}`}
          >
            {totalDescendants}
          </span>
        )}
      </div>

      {/* Линия вставки СНИЗУ (after) */}
      {dropPos === "after" && (
        <div className="absolute -bottom-0.5 left-0 right-0 h-0.5 bg-emerald-400 z-30 pointer-events-none shadow-[0_0_8px_rgba(52,211,153,0.95)] flex items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 -ml-0.5" />
        </div>
      )}

      {/* Рекурсивный рендеринг детей на любую глубину */}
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

export function BlocksExplorer() {
  const currentJson = useCanvasStore((s) => s.currentJson);
  const activeSectionKey = useCanvasStore((s) => s.activeSectionKey);
  const setActiveSectionKey = useCanvasStore((s) => s.setActiveSectionKey);
  const clickedKey = useCanvasStore((s) => s.clickedKey);
  const setClickedKey = useCanvasStore((s) => s.setClickedKey);
  const hoveredKey = useCanvasStore((s) => s.hoveredKey);
  const collapsedKeys = useCanvasStore((s) => s.collapsedKeys);
  const setCollapsedKeys = useCanvasStore((s) => s.setCollapsedKeys);

  // 🚀 Состояние Drag-and-Drop в сайдбаре
  const [draggedSidebarKey, setDraggedSidebarKey] = useState<string | null>(
    null,
  );
  const [dropTargetState, setDropTargetState] = useState<{
    key: string;
    position: SidebarDropPosition;
  } | null>(null);

  const draggedKeyRef = useRef<string | null>(null);

  // Все ключи, раскрытые в сайдбаре (по умолчанию раскрываем корневые папки)
  const [sidebarExpandedKeys, setSidebarExpandedKeys] = useState<Set<string>>(
    () => {
      const initial = new Set<string>();
      if (Array.isArray(currentJson)) {
        for (const root of currentJson) {
          const k = getNodeKey(root);
          if (k) initial.add(k);
        }
      }
      return initial;
    },
  );

  const toggleSidebarExpand = useCallback(
    (key: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setSidebarExpandedKeys((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
    },
    [],
  );

  const handleSelectNode = useCallback(
    (targetKey: string, isRootNode: boolean) => {
      const store = useCanvasStore.getState();

      // Выводим выбранную секцию / ноду на канвас
      store.setActiveSectionKey(targetKey);
      store.setClickedKey(targetKey);

      // Гарантируем, что выбранная нода развёрнута на канвасе
      if (store.collapsedKeys.has(targetKey)) {
        const nextCollapsed = new Set(store.collapsedKeys);
        nextCollapsed.delete(targetKey);
        store.setCollapsedKeys(nextCollapsed);
      }

      // Диспатчим событие в iframe превью
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("plaza-node-selected", {
            detail: {
              key: targetKey,
              _key: targetKey,
              source: "blocks-explorer",
            },
          }),
        );
      }

      // Плавный скролл канваса к карточке
      setTimeout(() => {
        const cardEl = document.querySelector(`[data-node-key="${targetKey}"]`);
        cardEl?.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "center",
        });
      }, 80);
    },
    [],
  );

  const toggleCanvasCollapse = useCallback(
    (rootKey: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const next = new Set(useCanvasStore.getState().collapsedKeys);
      if (next.has(rootKey)) {
        next.delete(rootKey);
      } else {
        next.add(rootKey);
      }
      setCollapsedKeys(next);
    },
    [setCollapsedKeys],
  );

  // 🚀 DnD хэндлеры
  const handleDragStartNode = useCallback(
    (key: string, e: React.DragEvent) => {
      e.stopPropagation();
      draggedKeyRef.current = key;
      setDraggedSidebarKey(key);
      e.dataTransfer.setData("text/plain", key);
      e.dataTransfer.effectAllowed = "move";
    },
    [],
  );

  const handleDragOverNode = useCallback(
    (targetKey: string, hasChildren: boolean, e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const sourceKey = draggedKeyRef.current;
      if (!sourceKey || sourceKey === targetKey) return;

      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const relY = (e.clientY - rect.top) / rect.height;

      let position: SidebarDropPosition;
      if (hasChildren && relY >= 0.28 && relY <= 0.72) {
        position = "inside";
      } else if (relY < 0.5) {
        position = "before";
      } else {
        position = "after";
      }

      setDropTargetState((prev) => {
        if (prev?.key === targetKey && prev?.position === position) return prev;
        return { key: targetKey, position };
      });
    },
    [],
  );

  const handleDragLeaveNode = useCallback((targetKey: string, e: React.DragEvent) => {
    e.stopPropagation();
    // Сбрасываем, только если курсор вышел за пределы элемента
    const nextTarget = e.relatedTarget as Node | null;
    if (!(e.currentTarget as HTMLElement).contains(nextTarget)) {
      setDropTargetState((prev) => (prev?.key === targetKey ? null : prev));
    }
  }, []);

  const handleDropNode = useCallback(
    async (targetKey: string, e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const sourceKey = draggedKeyRef.current || e.dataTransfer.getData("text/plain");
      const dropState = dropTargetState;

      setDropTargetState(null);
      setDraggedSidebarKey(null);
      draggedKeyRef.current = null;

      if (!sourceKey || !targetKey || sourceKey === targetKey || !dropState) {
        return;
      }

      const store = useCanvasStore.getState();
      const currentTree = store.currentJson;

      const updated = moveNodesGroup(
        currentTree,
        [sourceKey],
        targetKey,
        dropState.position,
      );

      if (updated !== currentTree) {
        await store.persist(updated);
        store.showHud(
          `Порядок изменён (${dropState.position === "before" ? "выше" : dropState.position === "after" ? "ниже" : "внутрь"})`,
          "success",
        );
      }
    },
    [dropTargetState],
  );

  const handleDragEndNode = useCallback(() => {
    setDraggedSidebarKey(null);
    setDropTargetState(null);
    draggedKeyRef.current = null;
  }, []);

  // Развернуть всё дерево сайдбара до самого конца
  const handleExpandAllSidebar = () => {
    const allKeys = collectAllKeysWithChildren(currentJson);
    setSidebarExpandedKeys(new Set(allKeys));
  };

  // Свернуть все папки в сайдбаре
  const handleCollapseAllSidebar = () => {
    setSidebarExpandedKeys(new Set());
  };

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
        onClick={() => {
          setActiveSectionKey(null);
          setClickedKey(null);
        }}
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

      {/* Полноценное рекурсивное дерево DOM на любую глубину с DnD */}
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
