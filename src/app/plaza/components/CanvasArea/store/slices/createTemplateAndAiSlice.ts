import type { StateCreator } from "zustand";
import type { HtmlNode } from "@/types/HtmlNode";
import { isDescendant } from "@/store/htmlTree";
import {
  findNodeInTree,
  collectAllDescendantKeys,
  collectAllTreeKeys,
  fillTemplateWithDonors,
  fillSingleSlotInPlace,
  fillMultipleSlotsInPlace,
  applyDonorToSlot,
  mutateNodeInTree,
  removeNodesByKeys,
  splitWorkspaceNodes,
  ensureUniqueKeys,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import { blendPresetStyleAction } from "@/actions/blendPresetStyleAction";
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

  isStyleTransplantMode: false,
  isBlendingStyles: false,

  armedDonorKey: null,

  toggleSplitMode: () =>
    set((state) => ({
      isSplit: !state.isSplit,
      rightKeys: !state.isSplit ? state.rightKeys : new Set(),
      isTemplateMode: !state.isSplit ? state.isTemplateMode : false,
      templateSlotKeys: !state.isSplit ? state.templateSlotKeys : [],
      activeCloneSlotKeys: !state.isSplit ? state.activeCloneSlotKeys : [],
      isStyleTransplantMode: !state.isSplit
        ? state.isStyleTransplantMode
        : false,
    })),

  toggleStyleTransplantMode: () => {
    const nextMode = !get().isStyleTransplantMode;
    set((state) => ({
      isStyleTransplantMode: nextMode,
      isSplit: nextMode ? true : state.isSplit,
    }));
    get().showHud(
      nextMode
        ? "AI Styler: Left — Figma donor, Right — preset. Click 'Transfer Styles (AI)'."
        : "AI Styler: off",
      "info",
    );
  },

  blendStylesFromPanes: async () => {
    const { currentJson, rightKeys, isSplit, isBlendingStyles } = get();
    if (isBlendingStyles) return false;

    const { leftNodes, rightNodes } = splitWorkspaceNodes(
      currentJson,
      rightKeys,
      isSplit,
    );

    if (leftNodes.length === 0) {
      get().showHud("No elements in the left panel (donor)!", "warning");
      return false;
    }

    if (rightNodes.length === 0) {
      get().showHud("No elements in the right panel (preset)!", "warning");
      return false;
    }

    set({ isBlendingStyles: true });
    get().showHud("AI is transferring styles from donor to preset...", "info");

    try {
      const res = await blendPresetStyleAction({
        donorNode: leftNodes,
        presetNode: rightNodes,
      });

      if (!res.success || !res.styledPreset || res.styledPreset.length === 0) {
        set({ isBlendingStyles: false });
        get().showHud(res.error || "Failed to transfer styles", "warning");
        return false;
      }

      const existingLeftKeys = collectAllTreeKeys(leftNodes);
      const newRightNodes = ensureUniqueKeys(
        res.styledPreset,
        existingLeftKeys,
      );
      const newRightKeys = collectAllTreeKeys(newRightNodes);
      const nextTree = [...leftNodes, ...newRightNodes];

      set({
        rightKeys: newRightKeys,
        isBlendingStyles: false,
      });

      await get().persist(nextTree, true);
      get().showHud("Styles transferred to preset!", "success");
      return true;
    } catch (err: unknown) {
      console.error("[useCanvasStore] blendStylesFromPanes error:", err);
      set({ isBlendingStyles: false });
      const msg =
        err instanceof Error ? err.message : "Error during style transfer";
      get().showHud(msg, "warning");
      return false;
    }
  },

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
        ? "Template mode: ON. Click right nodes to assign slots [1], [2]..., then click or marquee left nodes to clone."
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
  fillTemplateFromDonors: async (donorKeys: string[]) => {
    const { currentJson, rightKeys, templateSlotKeys } = get();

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

    const result = fillTemplateWithDonors(
      currentJson,
      rightKeys,
      templateSlotKeys,
      donorKeys,
    );

    if (!result) return false;

    const usedSet = new Set(result.usedDonorKeys);

    set((state) => ({
      activeCloneSlotKeys: result.remainingClonedSlotKeys,
      clickedKey:
        state.clickedKey && usedSet.has(state.clickedKey)
          ? null
          : state.clickedKey,
      hoveredKey:
        state.hoveredKey && usedSet.has(state.hoveredKey)
          ? null
          : state.hoveredKey,
    }));

    if (result.warning) {
      get().showHud(result.warning, "warning");
    } else if (result.remainingClonedSlotKeys.length === 0) {
      get().showHud(
        `Template cloned (${result.usedCount}/${templateSlotKeys.length})! Ready for next donors`,
        "success",
      );
    } else {
      get().showHud(
        `Cloned! Filled ${result.usedCount}/${templateSlotKeys.length} — ${result.remainingClonedSlotKeys.length} slot(s) remaining`,
        "info",
      );
    }

    await get().persist(result.nextTree);
    return true;
  },

  fillNextTemplateSlot: async (donorKey: string) => {
    const { currentJson, rightKeys, templateSlotKeys, activeCloneSlotKeys } =
      get();

    if (templateSlotKeys.length === 0) {
      get().showHud(
        "No slots assigned! Click nodes in Right Pane first.",
        "warning",
      );
      return false;
    }

    if (activeCloneSlotKeys.length === 0) {
      return get().fillTemplateFromDonors([donorKey]);
    }

    const targetSlotKey = activeCloneSlotKeys[0];
    if (targetSlotKey === donorKey) {
      return false;
    }

    const result = fillSingleSlotInPlace(
      currentJson,
      rightKeys,
      targetSlotKey,
      donorKey,
    );

    if (!result) return false;

    const remainingSlots = activeCloneSlotKeys.slice(1);
    const shouldAddToRight = rightKeys.has(targetSlotKey);

    set((state) => {
      const nextRight = new Set(state.rightKeys);
      if (shouldAddToRight) {
        for (const k of result.addedRightKeys) {
          nextRight.add(k);
        }
      }
      return {
        rightKeys: nextRight,
        activeCloneSlotKeys: remainingSlots,
        clickedKey: state.clickedKey === donorKey ? null : state.clickedKey,
        hoveredKey: state.hoveredKey === donorKey ? null : state.hoveredKey,
      };
    });

    const filledCount = templateSlotKeys.length - remainingSlots.length;
    if (remainingSlots.length === 0) {
      get().showHud(
        `Template clone complete (${templateSlotKeys.length}/${templateSlotKeys.length})! Ready for next donors`,
        "success",
      );
    } else {
      get().showHud(
        `Filled slot ${filledCount}/${templateSlotKeys.length}! ${remainingSlots.length} slot(s) remaining`,
        "info",
      );
    }

    await get().persist(result.nextTree);
    return true;
  },

  fillTemplateSlotsBatch: async (donorKeys: string[]) => {
    const { currentJson, rightKeys, templateSlotKeys, activeCloneSlotKeys } =
      get();

    if (templateSlotKeys.length === 0 || donorKeys.length === 0) {
      return false;
    }

    if (activeCloneSlotKeys.length === 0) {
      return get().fillTemplateFromDonors(donorKeys);
    }

    const result = fillMultipleSlotsInPlace(
      currentJson,
      rightKeys,
      activeCloneSlotKeys,
      donorKeys,
    );

    if (!result) return false;

    const usedSet = new Set(result.usedDonorKeys);
    const shouldAddToRight = rightKeys.has(activeCloneSlotKeys[0]);

    set((state) => {
      const nextRight = new Set(state.rightKeys);
      if (shouldAddToRight) {
        for (const k of result.addedRightKeys) {
          nextRight.add(k);
        }
      }
      return {
        rightKeys: nextRight,
        activeCloneSlotKeys: result.remainingSlotKeys,
        clickedKey:
          state.clickedKey && usedSet.has(state.clickedKey)
            ? null
            : state.clickedKey,
        hoveredKey:
          state.hoveredKey && usedSet.has(state.hoveredKey)
            ? null
            : state.hoveredKey,
      };
    });

    if (result.excessCount > 0) {
      get().showHud(
        `Filled ${result.filledCount} slot(s). ${result.excessCount} excess donor(s) skipped.`,
        "warning",
      );
    } else if (result.remainingSlotKeys.length === 0) {
      get().showHud(
        `Template clone complete! Ready for next donors`,
        "success",
      );
    } else {
      get().showHud(
        `Filled ${result.filledCount} slot(s)! ${result.remainingSlotKeys.length} remaining`,
        "info",
      );
    }

    await get().persist(result.nextTree);
    return true;
  },
});
