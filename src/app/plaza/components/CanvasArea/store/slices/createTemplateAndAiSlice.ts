import type { StateCreator } from "zustand";
import type { HtmlNode } from "@/types/HtmlNode";
import { isDescendant } from "@/store/htmlTree";
import {
  findNodeInTree,
  collectAllDescendantKeys,
  fillMultipleSlotsInPlace,
  replaceTemplateWithDuplicate,
  applyDonorToSlot,
  mutateNodeInTree,
  removeNodesByKeys,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import type { CanvasState, TemplateAndAiSlice } from "../canvasStore.types";

function collectSubtreeKeys(tree: HtmlNode[], keys: string[]): string[] {
  const allSubtreeKeys: string[] = [];
  for (const k of keys) {
    const subtree = findNodeInTree(tree, k);
    if (subtree) {
      allSubtreeKeys.push(...collectAllDescendantKeys(subtree));
    } else {
      allSubtreeKeys.push(k);
    }
  }
  return allSubtreeKeys;
}

export const createTemplateAndAiSlice: StateCreator<
  CanvasState,
  [],
  [],
  TemplateAndAiSlice
> = (set, get) => ({
  isSplit: false,
  rightKeys: new Set<string>(),
  isDonorMode: false,

  isTemplateMode: false,
  templateSlotKeys: [],
  activeCloneSlotKeys: [],

  armedDonorKey: null,

  toggleSplitMode: () =>
    set((state) => ({
      isSplit: !state.isSplit,
      rightKeys: !state.isSplit ? state.rightKeys : new Set(),
      isTemplateMode: !state.isSplit ? state.isTemplateMode : false,
      templateSlotKeys: !state.isSplit ? state.templateSlotKeys : [],
      activeCloneSlotKeys: !state.isSplit ? state.activeCloneSlotKeys : [],
    })),

  toggleDonorMode: () => set((state) => ({ isDonorMode: !state.isDonorMode })),

  setDonorMode: (val) => set({ isDonorMode: val }),

  setRightKeys: (keys) =>
    set((state) => ({
      rightKeys: typeof keys === "function" ? keys(state.rightKeys) : keys,
    })),

  moveKeysToRightPane: (keys) => {
    const allSubtreeKeys = collectSubtreeKeys(get().currentJson, keys);
    set((state) => {
      const next = new Set(state.rightKeys);
      for (const k of allSubtreeKeys) next.add(k);
      return { rightKeys: next };
    });
  },

  moveKeysToLeftPane: (keys) => {
    const allSubtreeKeys = collectSubtreeKeys(get().currentJson, keys);
    set((state) => {
      const next = new Set(state.rightKeys);
      for (const k of allSubtreeKeys) next.delete(k);
      return {
        rightKeys: next,
        templateSlotKeys: state.templateSlotKeys.filter(
          (slotKey) => !allSubtreeKeys.includes(slotKey),
        ),
        activeCloneSlotKeys: [],
      };
    });
  },

  setArmedDonorKey: (key) => set({ armedDonorKey: key }),

  applyArmedDonorToTarget: async (targetKey: string) => {
    const { currentJson, armedDonorKey, rightKeys } = get();
    if (!armedDonorKey || !targetKey || armedDonorKey === targetKey) {
      return false;
    }

    const donorNode = findNodeInTree(currentJson, armedDonorKey);
    const targetNode = findNodeInTree(currentJson, targetKey);
    if (!donorNode || !targetNode) {
      set({ armedDonorKey: null });
      return false;
    }

    if (
      isDescendant(donorNode, targetKey) ||
      isDescendant(targetNode, armedDonorKey)
    ) {
      get().showHud("Cannot merge parent with its own descendant", "warning");
      return false;
    }

    const nextTargetNode = applyDonorToSlot(targetNode, donorNode);

    const addedRightKeys: string[] = [];
    if (
      rightKeys.has(targetKey) &&
      (!targetNode.children || targetNode.children.length === 0) &&
      Array.isArray(nextTargetNode.children) &&
      nextTargetNode.children.length > 0
    ) {
      for (const child of nextTargetNode.children) {
        addedRightKeys.push(...collectAllDescendantKeys(child));
      }
    }

    const updatedTree = mutateNodeInTree(
      currentJson,
      targetKey,
      () => nextTargetNode,
    );
    const nextTree = removeNodesByKeys(updatedTree, new Set([armedDonorKey]));

    set((state) => {
      const nextRight = new Set(state.rightKeys);
      nextRight.delete(armedDonorKey);
      for (const k of addedRightKeys) {
        nextRight.add(k);
      }
      return {
        rightKeys: nextRight,
        armedDonorKey: null,
        templateSlotKeys: state.templateSlotKeys.filter(
          (k) => k !== armedDonorKey,
        ),
        clickedKey:
          state.clickedKey === armedDonorKey ? null : state.clickedKey,
        hoveredKey:
          state.hoveredKey === armedDonorKey ? null : state.hoveredKey,
      };
    });

    get().showHud("Donor applied!", "success");
    await get().persist(nextTree);
    return true;
  },

  toggleTemplateMode: () => {
    const nextMode = !get().isTemplateMode;
    set((state) => ({
      isTemplateMode: nextMode,
      isSplit: nextMode ? true : state.isSplit,
      templateSlotKeys: nextMode ? state.templateSlotKeys : [],
      activeCloneSlotKeys: [],
    }));
    get().showHud(
      nextMode
        ? "Template mode: ON. Click right nodes to set slots [1], [2]..., then select left nodes to fill all slots and replace template."
        : "Template mode: OFF",
      "info",
    );
  },

  toggleTemplateSlot: (key: string) => {
    if (!key) return;
    set((state) => {
      const existingIdx = state.templateSlotKeys.indexOf(key);
      const updated =
        existingIdx !== -1
          ? state.templateSlotKeys.filter((k) => k !== key)
          : [...state.templateSlotKeys, key];
      return { templateSlotKeys: updated, activeCloneSlotKeys: [] };
    });
  },

  clearTemplateSlots: () =>
    set({ templateSlotKeys: [], activeCloneSlotKeys: [] }),

  fillTemplateFromDonors: async (donorKeys: string[]) =>
    get().fillTemplateSlotsBatch(donorKeys),

  fillNextTemplateSlot: async (donorKey: string) =>
    get().fillTemplateSlotsBatch([donorKey]),

  fillTemplateSlotsBatch: async (donorKeys: string[]) => {
    const { currentJson, rightKeys, templateSlotKeys, activeCloneSlotKeys } =
      get();

    if (templateSlotKeys.length === 0) {
      get().showHud(
        "No slots assigned in template! Click nodes in Right Pane first.",
        "warning",
      );
      return false;
    }

    if (rightKeys.size === 0) {
      get().showHud("Right pane template is empty!", "warning");
      return false;
    }

    if (donorKeys.length === 0) {
      return false;
    }

    const targetSlots =
      activeCloneSlotKeys.length > 0 ? activeCloneSlotKeys : templateSlotKeys;

    const result = fillMultipleSlotsInPlace(
      currentJson,
      rightKeys,
      targetSlots,
      donorKeys,
    );

    if (!result) return false;

    const usedSet = new Set(result.usedDonorKeys);
    const tempRightKeys = new Set(rightKeys);
    for (const k of result.addedRightKeys) {
      tempRightKeys.add(k);
    }

    // Если заполнены ещё не все отмеченные поля — сохраняем прогресс и ждём остальные,
    // не дублируя блок до полного заполнения всех слотов
    if (result.remainingSlotKeys.length > 0) {
      get().recordSnapshot();

      set((state) => ({
        rightKeys: tempRightKeys,
        activeCloneSlotKeys: result.remainingSlotKeys,
        clickedKey:
          state.clickedKey && usedSet.has(state.clickedKey)
            ? null
            : state.clickedKey,
        hoveredKey:
          state.hoveredKey && usedSet.has(state.hoveredKey)
            ? null
            : state.hoveredKey,
      }));

      const filledTotal =
        templateSlotKeys.length - result.remainingSlotKeys.length;
      get().showHud(
        `Filled ${filledTotal}/${templateSlotKeys.length} — ${result.remainingSlotKeys.length} slot(s) remaining`,
        "info",
      );

      await get().persist(result.nextTree, false);
      return true;
    }

    // Все отмеченные поля заполнены — дублируем блок в правой панели,
    // удаляем оригинал и полностью завершаем режим Template
    const replaced = replaceTemplateWithDuplicate(
      result.nextTree,
      tempRightKeys,
      templateSlotKeys,
    );

    if (!replaced) return false;

    get().recordSnapshot();

    set((state) => {
      const nextCollapsed = new Set<string>();
      for (const k of state.collapsedKeys) {
        nextCollapsed.add(replaced.keyMap.get(k) ?? k);
      }

      const remapOrClear = (k: string | null) => {
        if (!k) return null;
        if (replaced.keyMap.has(k)) return replaced.keyMap.get(k)!;
        return usedSet.has(k) ? null : k;
      };

      return {
        rightKeys: replaced.nextRightKeys,
        templateSlotKeys: [],
        activeCloneSlotKeys: [],
        isTemplateMode: false,
        collapsedKeys: nextCollapsed,
        clickedKey: remapOrClear(state.clickedKey),
        hoveredKey: remapOrClear(state.hoveredKey),
        activeSectionKey: remapOrClear(state.activeSectionKey),
        armedDonorKey: remapOrClear(state.armedDonorKey),
      };
    });

    if (result.excessCount > 0) {
      get().showHud(
        `Done! Filled all ${templateSlotKeys.length} slots (${result.excessCount} excess skipped). Duplicate replaced original.`,
        "warning",
      );
    } else {
      get().showHud(
        `Done! Template (${templateSlotKeys.length}/${templateSlotKeys.length}) replaced by duplicate in right pane.`,
        "success",
      );
    }

    await get().persist(replaced.nextTree, false);
    return true;
  },
});
