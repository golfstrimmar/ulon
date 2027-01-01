import type { StateCreator } from "zustand";
import type { HtmlNode } from "@/types/HtmlNode";
import type { BreakpointId } from "@/app/plaza/components/PreviewArea/types/breakpoints";
import {
  collectAllDescendantKeys,
  collectAllTreeKeys,
  moveNodesGroup,
  duplicateNodesGroup,
  mergeDonorIntoTarget,
  computeToggledCollapsedKeys,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  type CanvasState,
  type UiAndDndSlice,
} from "../canvasStore.types";

let hudTimeout: ReturnType<typeof setTimeout> | null = null;

export const createUiAndDndSlice: StateCreator<
  CanvasState,
  [],
  [],
  UiAndDndSlice
> = (set, get) => ({
  collapsedKeys: new Set<string>(),
  clickedKey: null,
  hoveredKey: null,
  activeSectionKey: null,
  isolatedExtraKeys: [],
  hudMessage: null,

  activeBreakpointId: "full",
  customBreakpointWidth: null,
  customBreakpointHeight: null,
  isBreakpointRotated: false,
  previewMeasuredWidth: null,

  selectionBox: null,
  selectedKeys: new Set<string>(),

  isAsideFloating: false,
  isCanvasFloating: false,

  liveContainerDraft: null,
  setLiveContainerDraft: (draft) => set({ liveContainerDraft: draft }),

  potentialDrag: null,
  draggedKeys: [],
  isDragging: false,
  dropTarget: null,
  dragMousePos: null,

  setClickedKey: (key) => set({ clickedKey: key }),
  setHoveredKey: (key) => set({ hoveredKey: key }),
  setActiveSectionKey: (key) => {
    set({ activeSectionKey: key, isolatedExtraKeys: [] });
  },

  toggleCollapseKey: (key) => {
    const next = new Set(get().collapsedKeys);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    set({ collapsedKeys: next });
  },

  setCollapsedKeys: (keys) => {
    set({ collapsedKeys: keys });
  },

  collapseAll: (keys) => {
    const next = new Set(keys);
    set({ collapsedKeys: next });
  },

  toggleCollapseAll: () => {
    const { currentJson, collapsedKeys } = get();
    const nextCollapsed = computeToggledCollapsedKeys(
      currentJson,
      collapsedKeys,
    );
    set({ collapsedKeys: nextCollapsed });
  },

  showHud: (text: string, type: "info" | "warning" | "success" = "info") => {
    if (hudTimeout) clearTimeout(hudTimeout);
    set({ hudMessage: { text, type } });
    hudTimeout = setTimeout(() => {
      set({ hudMessage: null });
      hudTimeout = null;
    }, 3200);
  },

  selectBreakpoint: (id: BreakpointId) => {
    set((state) => ({
      activeBreakpointId: id,
      customBreakpointWidth:
        id === "custom" ? state.customBreakpointWidth || 800 : null,
      customBreakpointHeight: id === "full" ? null : state.customBreakpointHeight,
      isBreakpointRotated: false,
    }));
  },

  setCustomBreakpointWidth: (width: number) => {
    const clamped = Math.max(280, Math.min(3840, Math.round(width)));
    set({
      activeBreakpointId: "custom",
      customBreakpointWidth: clamped,
      isBreakpointRotated: false,
    });
  },

  setCustomBreakpointHeight: (height: number | null) => {
    if (height === null) {
      set({ customBreakpointHeight: null });
      return;
    }
    const clamped = Math.max(140, Math.min(3840, Math.round(height)));
    set({ customBreakpointHeight: clamped });
  },

  toggleBreakpointRotate: () => {
    set((state) => ({
      isBreakpointRotated: !state.isBreakpointRotated,
    }));
  },

  setPreviewMeasuredWidth: (width: number | null) => {
    if (width === null || !Number.isFinite(width) || width <= 0) {
      set({ previewMeasuredWidth: null });
      return;
    }
    const rounded = Math.round(width);
    set((state) =>
      state.previewMeasuredWidth === rounded
        ? state
        : { previewMeasuredWidth: rounded },
    );
  },

  setSelectionBox: (box) => set({ selectionBox: box }),

  setSelectedKeys: (keys) =>
    set((state) => ({
      selectedKeys:
        typeof keys === "function" ? keys(state.selectedKeys) : keys,
    })),

  clearSelection: () => set({ selectedKeys: new Set() }),

  toggleCanvasFloating: () =>
    set((state) => ({ isCanvasFloating: !state.isCanvasFloating })),
  setCanvasFloating: (val) => set({ isCanvasFloating: val }),

  toggleAsideFloating: () =>
    set((state) => {
      const next = !(state.isAsideFloating && state.isCanvasFloating);
      return {
        isAsideFloating: next,
        isCanvasFloating: next,
      };
    }),
  setAsideFloating: (val) => set({ isAsideFloating: val }),

  startDragNode: (key, clientX, clientY) => {
    set({
      potentialDrag: { key, startX: clientX, startY: clientY },
    });
  },

  setPotentialDrag: (drag) => set({ potentialDrag: drag }),
  setDraggedKeys: (keys) => set({ draggedKeys: keys }),
  setIsDragging: (val) => set({ isDragging: val }),
  setDropTarget: (target) => set({ dropTarget: target }),
  setDragMousePos: (pos) => set({ dragMousePos: pos }),

  commitDrop: async () => {
    const { currentJson, draggedKeys, dropTarget, isSplit, rightKeys } = get();
    if (draggedKeys.length > 0 && dropTarget && dropTarget.key) {
      if (dropTarget.position === "donor") {
        const updated = mergeDonorIntoTarget(
          currentJson,
          draggedKeys,
          dropTarget.key,
        );
        set((state) => {
          const nextRight = new Set(state.rightKeys);
          for (const k of draggedKeys) nextRight.delete(k);
          return { rightKeys: nextRight };
        });
        await get().persist(updated);
      } else if (dropTarget.position === "self") {
        const existingKeys = collectAllTreeKeys(currentJson);
        const updated = duplicateNodesGroup(currentJson, draggedKeys);

        const clonedAllKeys: string[] = [];
        const collectNewNodes = (nodes: HtmlNode[]) => {
          for (const n of nodes) {
            const k = n._key || "";
            if (k && !existingKeys.has(k)) {
              clonedAllKeys.push(...collectAllDescendantKeys(n));
              continue;
            }
            if (Array.isArray(n.children)) collectNewNodes(n.children);
          }
        };
        collectNewNodes(updated);

        const shouldPutClonesInRight =
          isSplit && draggedKeys.every((k) => rightKeys.has(k));

        set((state) => {
          const nextCollapsed = new Set(state.collapsedKeys);
          for (const k of clonedAllKeys) {
            nextCollapsed.delete(k);
          }

          const nextRight = new Set(state.rightKeys);
          if (shouldPutClonesInRight) {
            for (const k of clonedAllKeys) {
              nextRight.add(k);
            }
          }

          const isDuplicatingActiveSection = Boolean(
            state.activeSectionKey &&
            draggedKeys.includes(state.activeSectionKey),
          );

          return {
            collapsedKeys: nextCollapsed,
            rightKeys: nextRight,
            activeSectionKey: isDuplicatingActiveSection
              ? null
              : state.activeSectionKey,
          };
        });

        await get().persist(updated);
        get().showHud("Node duplicated!", "success");
      } else {
        const updated = moveNodesGroup(
          currentJson,
          draggedKeys,
          dropTarget.key,
          dropTarget.position,
        );
        await get().persist(updated);
        get().showHud("Node moved!", "success");
      }
    }

    set({
      potentialDrag: null,
      draggedKeys: [],
      dropTarget: null,
      dragMousePos: null,
    });
  },

  cancelDrag: () => {
    set({
      potentialDrag: null,
      draggedKeys: [],
      dropTarget: null,
      dragMousePos: null,
    });
  },
});
