"use client";

import React, { useState, useCallback, useMemo } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  getNodeKey,
  findRootAncestorKey,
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

  // Дочерние теги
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

interface TreeNodeItemProps {
  node: HtmlNode;
  depth: number;
  isRoot?: boolean;
  expandedKeys: Set<string>;
  onToggleExpand: (key: string, e: React.MouseEvent) => void;
  onSelectNode: (key: string, isRootNode: boolean) => void;
  clickedKey: string | null;
  hoveredKey: string | null;
  collapsedKeys: Set<string>;
  onToggleCanvasCollapse?: (key: string, e: React.MouseEvent) => void;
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
  collapsedKeys,
  onToggleCanvasCollapse,
}: TreeNodeItemProps) {
  const nodeKey = getNodeKey(node);
  const childrenList = Array.isArray(node.children) ? node.children : [];
  const hasChildren = childrenList.length > 0;
  const isExpanded = expandedKeys.has(nodeKey);
  const isClicked = clickedKey === nodeKey;
  const isHovered = hoveredKey === nodeKey;
  const isCanvasCollapsed = collapsedKeys.has(nodeKey);
  const totalDescendants = countAllDescendants(node);

  const tag = (node.tag || "div").toLowerCase();
  const { icon, badge } = getNodePresentation(
    tag,
    hasChildren,
    isExpanded,
    isRoot,
  );

  const mainClass = node.class ? node.class.trim().split(/\s+/)[0] : "";
  const firstWordText = node.text ? node.text.trim().slice(0, 18) : "";

  return (
    <div className="flex flex-col">
      {/* Строка ноды */}
      <div
        onClick={() => onSelectNode(nodeKey, isRoot)}
        style={{ paddingLeft: `${Math.max(4, depth * 10 + 4)}px` }}
        className={`group pr-1.5 py-0.5 rounded cursor-pointer text-[11px] flex items-center gap-1 transition ${
          isClicked
            ? "bg-emerald-950/80 border border-emerald-500/70 text-emerald-200 shadow-[0_0_8px_rgba(16,185,129,0.35)]"
            : isHovered
              ? "bg-zinc-800/90 border border-zinc-700 text-zinc-100"
              : "border border-transparent hover:bg-zinc-800/60 text-zinc-300"
        }`}
        title={`<${tag}> ${node.class || ""}\nКлик — сфокусировать на канвасе и превью`}
      >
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
                collapsedKeys={collapsedKeys}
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

  // Режим Solo аккордеона: клик по блоку разворачивает его, а остальные блоки сворачивает
  const [isSoloMode, setIsSoloMode] = useState(false);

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
      const currentTree = store.currentJson;

      const rootKey = isRootNode
        ? targetKey
        : findRootAncestorKey(currentTree, targetKey);

      if (rootKey) {
        store.setActiveSectionKey(rootKey);

        if (isSoloMode) {
          const allRootKeys = currentTree
            .map((n) => getNodeKey(n))
            .filter(Boolean);
          const nextCollapsed = new Set(store.collapsedKeys);
          for (const k of allRootKeys) {
            if (k === rootKey) {
              nextCollapsed.delete(k);
            } else {
              nextCollapsed.add(k);
            }
          }
          store.setCollapsedKeys(nextCollapsed);
        } else {
          if (store.collapsedKeys.has(rootKey)) {
            const nextCollapsed = new Set(store.collapsedKeys);
            nextCollapsed.delete(rootKey);
            store.setCollapsedKeys(nextCollapsed);
          }
        }
      }

      store.setClickedKey(targetKey);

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
    [isSoloMode],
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
      {/* Панель быстрого управления: Свернуть / Развернуть / Solo */}
      <div className="grid grid-cols-3 gap-1 text-[10px]">
        <button
          type="button"
          onClick={handleCollapseAllSidebar}
          title="Свернуть все папки в сайдбаре"
          className="px-1 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 transition flex items-center justify-center gap-0.5 cursor-pointer"
        >
          <span>⇲</span>
          <span>Дерево</span>
        </button>

        <button
          type="button"
          onClick={handleExpandAllSidebar}
          title="Развернуть все папки дерева до конца"
          className="px-1 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 transition flex items-center justify-center gap-0.5 cursor-pointer"
        >
          <span>⇱</span>
          <span>Всё</span>
        </button>

        <button
          type="button"
          onClick={() => setIsSoloMode((prev) => !prev)}
          title={
            isSoloMode
              ? "Аккордеон ВКЛ: при клике раскрывается только один блок, остальные сворачиваются"
              : "Аккордеон ВЫКЛ: клик по блоку не сворачивает остальные"
          }
          className={`px-1 py-1 rounded border transition flex items-center justify-center gap-1 cursor-pointer font-bold ${
            isSoloMode
              ? "bg-purple-950/80 border-purple-400 text-purple-200 shadow-[0_0_10px_rgba(168,85,247,0.3)]"
              : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <span>🎯</span>
          <span>Solo</span>
        </button>
      </div>

      {/* Полноценное рекурсивное дерево DOM на любую глубину */}
      <div className="space-y-0.5 pt-0.5 max-h-[calc(100vh-220px)] overflow-y-auto custom-scrollbar pr-0.5">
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
            collapsedKeys={collapsedKeys}
            onToggleCanvasCollapse={toggleCanvasCollapse}
          />
        ))}
      </div>
    </div>
  );
}

export const SectionsExplorer = BlocksExplorer;
