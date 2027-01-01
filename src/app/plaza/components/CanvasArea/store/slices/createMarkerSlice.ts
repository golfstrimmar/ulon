import type { StateCreator } from "zustand";
import type { HtmlNode } from "@/types/HtmlNode";
import { deleteNodeFromArray } from "@/store/htmlTree";
import {
  findNodeInTree,
  findMarkerKeyInTree,
  createMarkerNode,
  insertNodesAdjacent,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import type { CanvasState, MarkerSlice } from "../canvasStore.types";

function insertMarkerRelativeToKey(
  tree: HtmlNode[],
  anchorKey: string | null,
  isSplit: boolean,
  rightKeys: Set<string>,
): { nextTree: HtmlNode[]; markerKey: string; putInRight: boolean } {
  const marker = createMarkerNode();
  const markerKey = marker._key!;

  if (anchorKey && findNodeInTree(tree, anchorKey)) {
    return {
      nextTree: insertNodesAdjacent(tree, anchorKey, [marker], "after"),
      markerKey,
      putInRight: isSplit && rightKeys.has(anchorKey),
    };
  }

  return {
    nextTree: [...tree, marker],
    markerKey,
    putInRight: false,
  };
}

export const createMarkerSlice: StateCreator<
  CanvasState,
  [],
  [],
  MarkerSlice
> = (set, get) => ({
  isArmingMarker: false,
  keepMarkerAfterInsert: false,

  toggleKeepMarkerAfterInsert: () =>
    set((state) => ({ keepMarkerAfterInsert: !state.keepMarkerAfterInsert })),

  setArmingMarker: (val) =>
    set({
      isArmingMarker: val,
      clickedKey: val ? null : get().clickedKey,
    }),

  toggleArmingMarker: () => {
    const { currentJson, isArmingMarker } = get();
    if (!currentJson || currentJson.length === 0) {
      void get().insertMarkerNode();
      return;
    }
    const next = !isArmingMarker;
    set({
      isArmingMarker: next,
      clickedKey: next ? null : get().clickedKey,
    });
    if (next) {
      get().showHud("📍 Click a node to place the marker", "info");
    }
  },

  placeMarkerAtNode: async (targetKey: string) => {
    const { currentJson, isSplit, rightKeys } = get();
    let tree = currentJson;
    const existingMarkerKey = findMarkerKeyInTree(tree);
    if (existingMarkerKey) {
      tree = deleteNodeFromArray(tree, existingMarkerKey);
    }

    const { nextTree, markerKey, putInRight } = insertMarkerRelativeToKey(
      tree,
      targetKey,
      isSplit,
      rightKeys,
    );

    set((state) => {
      const nextRight = new Set(state.rightKeys);
      if (existingMarkerKey) nextRight.delete(existingMarkerKey);
      if (putInRight) nextRight.add(markerKey);
      return {
        rightKeys: nextRight,
        isArmingMarker: false,
        clickedKey:
          existingMarkerKey && state.clickedKey === existingMarkerKey
            ? null
            : state.clickedKey,
      };
    });

    get().showHud(
      "Marker placed — click a button in Aside to insert",
      "success",
    );
    await get().persist(nextTree);
  },

  insertMarkerNode: async () => {
    const { currentJson, clickedKey, isSplit, rightKeys } = get();
    const existingMarkerKey = findMarkerKeyInTree(currentJson);

    if (existingMarkerKey) {
      set({ clickedKey: existingMarkerKey });
      get().showHud(
        "Marker is already on canvas — drag it where needed",
        "info",
      );
      return;
    }

    const { nextTree, markerKey, putInRight } = insertMarkerRelativeToKey(
      currentJson,
      clickedKey,
      isSplit,
      rightKeys,
    );

    if (putInRight) {
      set((state) => {
        const next = new Set(state.rightKeys);
        next.add(markerKey);
        return { rightKeys: next };
      });
    }

    get().showHud(
      "Marker added — drag it where needed and click a button in Aside",
      "success",
    );
    await get().persist(nextTree);
  },

  removeMarkerNode: async () => {
    const { currentJson } = get();
    const markerKey = findMarkerKeyInTree(currentJson);
    if (!markerKey) return;
    await get().deleteNode(markerKey);
  },
});
