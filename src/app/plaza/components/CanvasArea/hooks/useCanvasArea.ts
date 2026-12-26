"use client";

import { useRef, useEffect, useMemo, useCallback } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  getHtmlJson,
  getGlobalScss,
  getGlobalJs,
  saveGlobalScss,
  saveGlobalJs,
  saveHtmlJson,
} from "@/store/htmlStorage";
import { isDescendant } from "@/store/htmlTree";
import {
  extractStylesAndScriptsFromNodes,
  mergeScssWithoutDuplicates,
  mergeScriptsWithoutDuplicates,
  deduplicateScssBlocks,
  pruneEmptyClassesFromNodes,
  ensureUniqueKeys,
  getAllCollapsibleKeys,
  findNodeByCriteria,
  isPointInsideElement,
  splitWorkspaceNodes,
  findNodeInTree,
  resolveIsolatedNodes,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import { DB_KEY } from "@/app/plaza/components/CanvasArea/constants/theme";
import {
  saveColorVariables,
  extractColorVariablesFromScss,
} from "@/store/figmaColorStorage";
import { styleHistory } from "@/lib/styleHistory";
import { scriptsHistory } from "@/lib/scriptsHistory";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { useCanvasDnD } from "./useCanvasDnD";
import { useCanvasMarquee } from "./useCanvasMarquee";

function findAncestorKeys(nodes: HtmlNode[], targetKey: string): string[] {
  for (const node of nodes) {
    const key = node._key || "";
    if (key === targetKey) {
      return [];
    }
    if (Array.isArray(node.children) && node.children.length > 0) {
      if (findNodeInTree(node.children, targetKey)) {
        return key
          ? [key, ...findAncestorKeys(node.children, targetKey)]
          : findAncestorKeys(node.children, targetKey);
      }
    }
  }
  return [];
}

export function useCanvasArea() {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftPaneRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentJson = useCanvasStore((s) => s.currentJson);
  const isSplit = useCanvasStore((s) => s.isSplit);
  const rightKeys = useCanvasStore((s) => s.rightKeys);
  const activeSectionKey = useCanvasStore((s) => s.activeSectionKey);
  const isolatedExtraKeys = useCanvasStore((s) => s.isolatedExtraKeys);

  // ─────🔹 Контроллеры DnD и Marquee
  useCanvasDnD();
  const marquee = useCanvasMarquee({ containerRef });

  // ─────🔹 Прокрутка канваса к активной ноде по центру области просмотра (без скролла страницы)
  const scrollCanvasToNode = useCallback((key: string) => {
    if (typeof window === "undefined" || !key) return;

    if (scrollTimeoutRef.current !== null) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      scrollTimeoutRef.current = null;

      const cardEl = document.querySelector<HTMLElement>(
        `[data-node-key="${CSS.escape(key)}"]`,
      );
      if (!cardEl) return;

      const scrollContainer = cardEl.closest<HTMLElement>(".plaza-inner");
      if (!scrollContainer) return;

      const cardRect = cardEl.getBoundingClientRect();
      const containerRect = scrollContainer.getBoundingClientRect();

      const targetLeft =
        scrollContainer.scrollLeft +
        (cardRect.left - containerRect.left) -
        containerRect.width / 2 +
        cardRect.width / 2;

      const targetTop =
        scrollContainer.scrollTop +
        (cardRect.top - containerRect.top) -
        containerRect.height / 2 +
        cardRect.height / 2;

      const maxLeft = Math.max(
        0,
        scrollContainer.scrollWidth - scrollContainer.clientWidth,
      );
      const maxTop = Math.max(
        0,
        scrollContainer.scrollHeight - scrollContainer.clientHeight,
      );

      scrollContainer.scrollTo({
        left: Math.min(maxLeft, Math.max(0, targetLeft)),
        top: Math.min(maxTop, Math.max(0, targetTop)),
        behavior: "smooth",
      });
    }, 60);
  }, []);

  // ─────🔹 Разделение узлов на Pane 1 / Pane 2 в split-режиме
  const { leftNodes, rightNodes } = useMemo(
    () => splitWorkspaceNodes(currentJson, rightKeys, isSplit),
    [currentJson, rightKeys, isSplit],
  );

  // ─────🔹 Изоляция выбранной секции/ноды на канвасе
  const displayedLeftNodes = useMemo(() => {
    const isolated = resolveIsolatedNodes(
      leftNodes,
      activeSectionKey,
      isolatedExtraKeys,
    );
    return isolated ?? leftNodes;
  }, [leftNodes, activeSectionKey, isolatedExtraKeys]);

  // ─────🔹 Загрузка при монтировании
  const jsonDownload = async () => {
    try {
      const [dbScss, dbJs, data] = await Promise.all([
        getGlobalScss().catch(() => ""),
        getGlobalJs().catch(() => ""),
        getHtmlJson(DB_KEY).catch(() => null),
      ]);

      let currentScss = deduplicateScssBlocks(dbScss || "");
      let currentJs = dbJs || "";
      let stylesChanged = currentScss !== (dbScss || "");
      let scriptsChanged = false;

      if (data) {
        const list = Array.isArray(data) ? data : [data];
        const { cleanNodes, extractedScss, extractedScripts } =
          extractStylesAndScriptsFromNodes(list, {
            existingScss: currentScss,
            existingJs: currentJs,
          });

        if (extractedScss) {
          const mergedScss = mergeScssWithoutDuplicates(
            currentScss,
            extractedScss,
          );
          if (mergedScss !== currentScss) {
            currentScss = mergedScss;
            stylesChanged = true;
          }
        }
        if (extractedScripts.length > 0) {
          const mergedJs = mergeScriptsWithoutDuplicates(
            currentJs,
            extractedScripts,
          );
          if (mergedJs !== currentJs) {
            currentJs = mergedJs;
            scriptsChanged = true;
          }
        }

        const prunedNodes = pruneEmptyClassesFromNodes(
          cleanNodes,
          currentScss,
          currentJs,
        );
        const nodesWithKeys = ensureUniqueKeys(prunedNodes);
        useCanvasStore.getState().setCurrentJson(nodesWithKeys);

        styleHistory.init(currentScss);
        scriptsHistory.init(currentJs);

        await Promise.all([
          saveGlobalScss(currentScss),
          saveGlobalJs(currentJs),
          saveHtmlJson(DB_KEY, nodesWithKeys),
        ]);
      } else {
        useCanvasStore.getState().setCurrentJson([]);
        styleHistory.init(currentScss);
        scriptsHistory.init(currentJs);

        await Promise.all([
          saveGlobalScss(currentScss),
          saveGlobalJs(currentJs),
        ]);
      }

      // Синхронизируем цвета из SCSS проекта в локальную базу цветов
      const scssColors = extractColorVariablesFromScss(currentScss);
      if (scssColors.length > 0) {
        await saveColorVariables(scssColors);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("figma_colors:saved", { detail: scssColors }),
          );
        }
      }

      // Если во время старта доизвлеклись/дедуплицировались стили или скрипты — оповещаем PreviewArea
      if (typeof window !== "undefined") {
        if (stylesChanged) {
          window.dispatchEvent(
            new CustomEvent("plaza-styles-updated", { detail: currentScss }),
          );
        }
        if (scriptsChanged) {
          window.dispatchEvent(
            new CustomEvent("plaza-scripts-updated", { detail: currentJs }),
          );
        }
      }
    } catch (err) {
      console.error("[useCanvasArea] Mount error:", err);
    }
  };

  useEffect(() => {
    void jsonDownload();
  }, []);

  // ─────🔹 Перенос перетаскиваемых узлов между левой и правой панелями в split-режиме
  useEffect(() => {
    if (!isSplit) return;

    const handlePointerUp = (e: PointerEvent) => {
      const state = useCanvasStore.getState();
      const activeKeys = state.draggedKeys;
      if (activeKeys.length === 0) return;

      if (state.dropTarget?.position === "donor") {
        return;
      }

      if (isPointInsideElement(rightPaneRef.current, e.clientX, e.clientY)) {
        state.moveKeysToRightPane(activeKeys);
      } else if (
        isPointInsideElement(leftPaneRef.current, e.clientX, e.clientY)
      ) {
        state.moveKeysToLeftPane(activeKeys);
      }
    };

    window.addEventListener("pointerup", handlePointerUp, true);
    return () => {
      window.removeEventListener("pointerup", handlePointerUp, true);
    };
  }, [isSplit]);

  // ─────🔹 Слушаем клики и двойные клики удаления из PreviewArea
  useEffect(() => {
    const handleSelectFromPreview = (e: any) => {
      if (
        e.detail?.source === "modal-properties" ||
        e.detail?.source === "canvas-node-card" ||
        e.detail?.source === "blocks-explorer"
      ) {
        return;
      }

      const store = useCanvasStore.getState();
      const currentTree = store.currentJson;
      const target = findNodeByCriteria(currentTree, e.detail || {});

      if (store.armedDonorKey && target?._key) {
        void store.applyArmedDonorToTarget(target._key);
        return;
      }

      if (target && target._key) {
        const ancestorKeys = findAncestorKeys(currentTree, target._key);
        const hasCollapsedAncestor = ancestorKeys.some((k) =>
          store.collapsedKeys.has(k),
        );
        if (hasCollapsedAncestor) {
          const nextCollapsed = new Set(store.collapsedKeys);
          ancestorKeys.forEach((k) => nextCollapsed.delete(k));
          store.setCollapsedKeys(nextCollapsed);
        }

        if (target._key !== store.clickedKey) {
          store.setClickedKey(target._key);
        }

        scrollCanvasToNode(target._key);
      }
    };

    const handleDeleteFromPreview = (e: any) => {
      const detail = e?.detail || {};
      const store = useCanvasStore.getState();
      const currentTree = store.currentJson;
      const target = findNodeByCriteria(currentTree, detail);
      const targetKey = target?._key || detail.key || null;
      if (!targetKey) return;

      const deletedTouchesHovered = Boolean(
        store.hoveredKey &&
        (store.hoveredKey === targetKey ||
          (target && isDescendant(target, store.hoveredKey))),
      );
      if (deletedTouchesHovered) {
        store.setHoveredKey(null);
      }
      window.dispatchEvent(
        new CustomEvent("plaza-node-hovered", { detail: null }),
      );

      const deletedTouchesClicked = Boolean(
        store.clickedKey &&
        (store.clickedKey === targetKey ||
          (target && isDescendant(target, store.clickedKey))),
      );
      if (deletedTouchesClicked) {
        window.dispatchEvent(new CustomEvent("plaza-node-deselected"));
      }

      void store.deleteNode(targetKey);
      store.showHud(
        `Deleted <${target?.tag || detail.tag || "node"}> (Ctrl+Z to undo)`,
        "info",
      );
    };

    window.addEventListener("plaza-node-selected", handleSelectFromPreview);
    window.addEventListener("plaza-node-deleted", handleDeleteFromPreview);
    return () => {
      if (scrollTimeoutRef.current !== null) {
        clearTimeout(scrollTimeoutRef.current);
        scrollTimeoutRef.current = null;
      }
      window.removeEventListener(
        "plaza-node-selected",
        handleSelectFromPreview,
      );
      window.removeEventListener("plaza-node-deleted", handleDeleteFromPreview);
    };
  }, [scrollCanvasToNode]);

  // ─────🔹 Внешние события обновления дерева и сворачивания
  useEffect(() => {
    const handleTreeUpdated = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.source === "canvas-area") return;

      const nodes = Array.isArray(customEvent.detail)
        ? customEvent.detail
        : customEvent.detail?.nodes;

      if (Array.isArray(nodes)) {
        const withKeys = ensureUniqueKeys(nodes);
        useCanvasStore.getState().setCurrentJson(withKeys);
      } else {
        void jsonDownload();
      }
    };

    const handleExternalCollapseAll = () => {
      const allKeys = getAllCollapsibleKeys(
        useCanvasStore.getState().currentJson,
      );
      useCanvasStore.getState().collapseAll(allKeys);
    };

    window.addEventListener("plaza-tree-updated", handleTreeUpdated);
    window.addEventListener(
      "plaza-toggle-collapse-all",
      handleExternalCollapseAll,
    );

    return () => {
      window.removeEventListener("plaza-tree-updated", handleTreeUpdated);
      window.removeEventListener(
        "plaza-toggle-collapse-all",
        handleExternalCollapseAll,
      );
    };
  }, []);

  // ─────🔹 Хоткеи Undo / Redo (Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (
        (e.ctrlKey || e.metaKey) &&
        !e.shiftKey &&
        e.key.toLowerCase() === "z"
      ) {
        e.preventDefault();
        void useCanvasStore.getState().undo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === "y" ||
          (e.shiftKey && e.key.toLowerCase() === "z"))
      ) {
        e.preventDefault();
        void useCanvasStore.getState().redo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return {
    containerRef,
    leftPaneRef,
    rightPaneRef,
    leftNodes: displayedLeftNodes,
    rightNodes,
    handleMarqueePointerDown: marquee.handleMarqueePointerDown,
  };
}
