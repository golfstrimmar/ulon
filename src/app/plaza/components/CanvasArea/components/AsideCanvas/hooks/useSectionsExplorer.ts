"use client";

import { useState, useCallback, useRef } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  getNodeKey,
  moveNodesGroup,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  collectAllKeysWithChildren,
  type SidebarDropPosition,
} from "../models/sectionsExplorerModel";

export function useSectionsExplorer() {
  const currentJson = useCanvasStore((s) => s.currentJson);
  const activeSectionKey = useCanvasStore((s) => s.activeSectionKey);
  const setActiveSectionKey = useCanvasStore((s) => s.setActiveSectionKey);
  const clickedKey = useCanvasStore((s) => s.clickedKey);
  const setClickedKey = useCanvasStore((s) => s.setClickedKey);
  const hoveredKey = useCanvasStore((s) => s.hoveredKey);
  const collapsedKeys = useCanvasStore((s) => s.collapsedKeys);
  const setCollapsedKeys = useCanvasStore((s) => s.setCollapsedKeys);

  const [draggedSidebarKey, setDraggedSidebarKey] = useState<string | null>(
    null,
  );
  const [dropTargetState, setDropTargetState] = useState<{
    key: string;
    position: SidebarDropPosition;
  } | null>(null);

  const draggedKeyRef = useRef<string | null>(null);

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

  const handleSelectNode = useCallback((targetKey: string) => {
    const store = useCanvasStore.getState();

    store.setActiveSectionKey(targetKey);
    store.setClickedKey(targetKey);

    if (store.collapsedKeys.has(targetKey)) {
      const nextCollapsed = new Set(store.collapsedKeys);
      nextCollapsed.delete(targetKey);
      store.setCollapsedKeys(nextCollapsed);
    }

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

    setTimeout(() => {
      const cardEl = document.querySelector(`[data-node-key="${targetKey}"]`);
      cardEl?.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "center",
      });
    }, 80);
  }, []);

  const toggleCanvasCollapse = useCallback(
    (rootKey: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const next = new Set(useCanvasStore.getState().collapsedKeys);
      if (next.has(rootKey)) next.delete(rootKey);
      else next.add(rootKey);
      setCollapsedKeys(next);
    },
    [setCollapsedKeys],
  );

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

  const handleDragLeaveNode = useCallback(
    (targetKey: string, e: React.DragEvent) => {
      e.stopPropagation();
      const nextTarget = e.relatedTarget as Node | null;
      if (!(e.currentTarget as HTMLElement).contains(nextTarget)) {
        setDropTargetState((prev) => (prev?.key === targetKey ? null : prev));
      }
    },
    [],
  );

  const handleDropNode = useCallback(
    async (targetKey: string, e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const sourceKey =
        draggedKeyRef.current || e.dataTransfer.getData("text/plain");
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
          `Order updated (${dropState.position === "before" ? "above" : dropState.position === "after" ? "below" : "inside"})`,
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

  const handleExpandAllSidebar = useCallback(() => {
    setSidebarExpandedKeys(new Set(collectAllKeysWithChildren(currentJson)));
  }, [currentJson]);

  const handleCollapseAllSidebar = useCallback(() => {
    setSidebarExpandedKeys(new Set());
  }, []);

  const handleResetIsolation = useCallback(() => {
    setActiveSectionKey(null);
    setClickedKey(null);
  }, [setActiveSectionKey, setClickedKey]);

  return {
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
  };
}
