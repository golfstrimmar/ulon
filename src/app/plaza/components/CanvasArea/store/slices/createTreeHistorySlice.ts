import type { StateCreator } from "zustand";
import type { HtmlNode } from "@/types/HtmlNode";
import { deleteNodeFromArray } from "@/store/htmlTree";
import {
  saveHtmlJson,
  deleteHtmlJson,
  getGlobalScss,
  saveGlobalScss,
  getGlobalJs,
  saveGlobalJs,
  getFontsSettings,
  saveFontsSettings,
} from "@/store/htmlStorage";
import { syncColorsFromScssToDb } from "@/store/figmaColorStorage";
import {
  extractClassSnippet,
  hasClassInScss,
  updateClassInGlobalScss,
} from "@/lib/scssCompiler";
import {
  extractFontFaceBlocks,
  extractFontFamiliesFromCss,
} from "@/app/plaza/components/PreviewArea/models/fontFaceUtils";
import { extractFontFamilies } from "@/app/plaza/components/PreviewArea/models/previewModel";
import {
  findNodeInTree,
  collectAllDescendantKeys,
  normalizeSelectedKeys,
  applyBemClassesToSection,
  isSyntheticNodeClass,
  removeNodesByKeys,
  prepareAppendedNodes,
  mergeScssWithoutDuplicates,
  mergeScriptsWithoutDuplicates,
  deduplicateScssBlocks,
  pruneEmptyClassesFromNodes,
  findMarkerKeyInTree,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import { collectAllTreeKeys } from "@/app/plaza/components/CanvasArea/models/canvas/treeUtils";
import { DB_KEY } from "@/app/plaza/components/CanvasArea/constants/theme";
import {
  type CanvasState,
  type FontsSettingsSnapshot,
  type TreeHistorySlice,
  type TreeHistorySnapshot,
} from "../canvasStore.types";

async function syncTreeToDbAndNotify(
  nodes: HtmlNode[],
  source = "canvas-area",
) {
  if (nodes.length > 0) {
    await saveHtmlJson(DB_KEY, nodes);
  } else {
    await deleteHtmlJson(DB_KEY);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("plaza-tree-updated", {
        detail: { nodes, source },
      }),
    );
  }
}

async function persistGlobalScss(scss: string) {
  await saveGlobalScss(scss);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("plaza-styles-updated", { detail: scss }),
    );
  }
}

async function persistGlobalJs(js: string) {
  await saveGlobalJs(js);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("plaza-scripts-updated", { detail: js }),
    );
  }
}

async function persistFontsSettings(fontsSettings: FontsSettingsSnapshot) {
  await saveFontsSettings(fontsSettings);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("plaza-fonts-updated", { detail: fontsSettings }),
    );
  }
}

function createSnapshot(
  nodes: HtmlNode[],
  bundles?: {
    scss?: string;
    js?: string;
    fontsSettings?: FontsSettingsSnapshot;
    rightKeys?: string[];
    templateSlotKeys?: string[];
    activeCloneSlotKeys?: string[];
  },
): TreeHistorySnapshot {
  return {
    nodes: JSON.parse(JSON.stringify(nodes)),
    ...(bundles?.scss !== undefined ? { scss: bundles.scss } : {}),
    ...(bundles?.js !== undefined ? { js: bundles.js } : {}),
    ...(bundles?.fontsSettings !== undefined
      ? {
          fontsSettings: {
            fonts: [...bundles.fontsSettings.fonts],
            defaultFont: bundles.fontsSettings.defaultFont,
          },
        }
      : {}),
    ...(bundles?.rightKeys !== undefined
      ? { rightKeys: [...bundles.rightKeys] }
      : {}),
    ...(bundles?.templateSlotKeys !== undefined
      ? { templateSlotKeys: [...bundles.templateSlotKeys] }
      : {}),
    ...(bundles?.activeCloneSlotKeys !== undefined
      ? { activeCloneSlotKeys: [...bundles.activeCloneSlotKeys] }
      : {}),
  };
}

async function readCurrentBundles(
  needScss: boolean,
  needJs: boolean,
  needFonts = false,
) {
  const [scss, js, fontsSettings] = await Promise.all([
    needScss ? getGlobalScss().catch(() => "") : Promise.resolve(undefined),
    needJs ? getGlobalJs().catch(() => "") : Promise.resolve(undefined),
    needFonts
      ? getFontsSettings().catch(() => ({ fonts: [], defaultFont: "" }))
      : Promise.resolve(undefined),
  ]);
  return { scss, js, fontsSettings };
}

function buildRestoredTreeState(
  state: CanvasState,
  snapshot: TreeHistorySnapshot,
) {
  const targetNodes = snapshot.nodes;
  const validKeys = collectAllTreeKeys(targetNodes);
  const nextActiveSection =
    state.activeSectionKey && validKeys.has(state.activeSectionKey)
      ? state.activeSectionKey
      : null;

  const sourceRightKeys = snapshot.rightKeys ?? Array.from(state.rightKeys);
  const sourceSlotKeys = snapshot.templateSlotKeys ?? state.templateSlotKeys;
  const sourceActiveCloneKeys =
    snapshot.activeCloneSlotKeys ?? state.activeCloneSlotKeys;

  return {
    currentJson: targetNodes,
    clickedKey:
      state.clickedKey && validKeys.has(state.clickedKey)
        ? state.clickedKey
        : null,
    hoveredKey:
      state.hoveredKey && validKeys.has(state.hoveredKey)
        ? state.hoveredKey
        : null,
    activeSectionKey: nextActiveSection,
    isolatedExtraKeys: nextActiveSection
      ? state.isolatedExtraKeys.filter((k) => validKeys.has(k))
      : [],
    armedDonorKey:
      state.armedDonorKey && validKeys.has(state.armedDonorKey)
        ? state.armedDonorKey
        : null,
    selectedKeys: new Set(
      [...state.selectedKeys].filter((k) => validKeys.has(k)),
    ),
    rightKeys: new Set(sourceRightKeys.filter((k) => validKeys.has(k))),
    templateSlotKeys: sourceSlotKeys.filter((k) => validKeys.has(k)),
    activeCloneSlotKeys: sourceActiveCloneKeys.filter((k) => validKeys.has(k)),
  };
}

async function restoreBundlesFromSnapshot(snapshot: TreeHistorySnapshot) {
  const tasks: Promise<void>[] = [];
  if (snapshot.scss !== undefined) {
    tasks.push(persistGlobalScss(snapshot.scss));
  }
  if (snapshot.js !== undefined) {
    tasks.push(persistGlobalJs(snapshot.js));
  }
  if (snapshot.fontsSettings !== undefined) {
    tasks.push(persistFontsSettings(snapshot.fontsSettings));
  }
  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
}

function pruneRemovedKeys(state: CanvasState, removedSet: Set<string>) {
  const nextSelected = new Set(state.selectedKeys);
  const nextRight = new Set(state.rightKeys);
  const nextCollapsed = new Set(state.collapsedKeys);
  removedSet.forEach((k) => {
    nextSelected.delete(k);
    nextRight.delete(k);
    nextCollapsed.delete(k);
  });

  return {
    selectedKeys: nextSelected,
    rightKeys: nextRight,
    collapsedKeys: nextCollapsed,
    activeSectionKey: removedSet.has(state.activeSectionKey || "")
      ? null
      : state.activeSectionKey,
    isolatedExtraKeys: removedSet.has(state.activeSectionKey || "")
      ? []
      : state.isolatedExtraKeys.filter((k) => !removedSet.has(k)),
    templateSlotKeys: state.templateSlotKeys.filter((k) => !removedSet.has(k)),
    activeCloneSlotKeys: state.activeCloneSlotKeys.filter(
      (k) => !removedSet.has(k),
    ),
    clickedKey: removedSet.has(state.clickedKey || "")
      ? null
      : state.clickedKey,
    hoveredKey: removedSet.has(state.hoveredKey || "")
      ? null
      : state.hoveredKey,
    armedDonorKey: removedSet.has(state.armedDonorKey || "")
      ? null
      : state.armedDonorKey,
  };
}

export const createTreeHistorySlice: StateCreator<
  CanvasState,
  [],
  [],
  TreeHistorySlice
> = (set, get) => ({
  currentJson: [],
  historyStack: [],
  futureStack: [],
  canUndo: false,
  canRedo: false,

  setCurrentJson: (nodes) => set({ currentJson: nodes }),

  recordSnapshot: (bundles) => {
    const { currentJson, rightKeys, templateSlotKeys, activeCloneSlotKeys } =
      get();
    const snapshot = createSnapshot(currentJson, {
      rightKeys: Array.from(rightKeys),
      templateSlotKeys: [...templateSlotKeys],
      activeCloneSlotKeys: [...activeCloneSlotKeys],
      ...bundles,
    });
    set((state) => ({
      historyStack: [...state.historyStack.slice(-49), snapshot],
      futureStack: [],
      canUndo: true,
      canRedo: false,
    }));
  },

  persist: async (next, recordHistory = true, bundles) => {
    if (recordHistory) {
      get().recordSnapshot(bundles);
    }

    set({ currentJson: next });

    try {
      await syncTreeToDbAndNotify(next);
    } catch (e) {
      console.error("[useCanvasStore] Persist error:", e);
    }
  },

  deleteNode: async (key: string) => {
    const current = get().currentJson;
    const targetNode = findNodeInTree(current, key);
    const removedSet = new Set(
      targetNode ? collectAllDescendantKeys(targetNode) : [key],
    );
    const next = deleteNodeFromArray(current, key);

    set((state) => pruneRemovedKeys(state, removedSet));
    await get().persist(next);
  },

  deleteSelectedNodes: async () => {
    const { currentJson, selectedKeys } = get();
    if (selectedKeys.size === 0) return;

    const orderedKeys = normalizeSelectedKeys(currentJson, selectedKeys);
    if (orderedKeys.length === 0) return;

    const removedAllKeys = new Set<string>();
    for (const k of orderedKeys) {
      const node = findNodeInTree(currentJson, k);
      if (node) {
        collectAllDescendantKeys(node).forEach((id) => removedAllKeys.add(id));
      } else {
        removedAllKeys.add(k);
      }
    }

    const next = removeNodesByKeys(currentJson, new Set(orderedKeys));

    set((state) => ({
      ...pruneRemovedKeys(state, removedAllKeys),
      selectedKeys: new Set(),
    }));
    await get().persist(next);
  },

  undo: async () => {
    const state = get();
    if (state.historyStack.length === 0) return;

    const previousSnapshot = state.historyStack[state.historyStack.length - 1];
    const currentBundles = await readCurrentBundles(
      previousSnapshot.scss !== undefined,
      previousSnapshot.js !== undefined,
      previousSnapshot.fontsSettings !== undefined,
    );
    const newHistory = state.historyStack.slice(0, -1);
    const newFuture = [
      createSnapshot(state.currentJson, {
        ...currentBundles,
        rightKeys: Array.from(state.rightKeys),
        templateSlotKeys: [...state.templateSlotKeys],
        activeCloneSlotKeys: [...state.activeCloneSlotKeys],
      }),
      ...state.futureStack,
    ].slice(0, 50);

    const restored = buildRestoredTreeState(state, previousSnapshot);
    set({
      ...restored,
      historyStack: newHistory,
      futureStack: newFuture,
      canUndo: newHistory.length > 0,
      canRedo: true,
    });

    await Promise.all([
      restoreBundlesFromSnapshot(previousSnapshot),
      syncTreeToDbAndNotify(previousSnapshot.nodes),
    ]);
  },

  redo: async () => {
    const state = get();
    if (state.futureStack.length === 0) return;

    const nextSnapshot = state.futureStack[0];
    const currentBundles = await readCurrentBundles(
      nextSnapshot.scss !== undefined,
      nextSnapshot.js !== undefined,
      nextSnapshot.fontsSettings !== undefined,
    );
    const newFuture = state.futureStack.slice(1);
    const newHistory = [
      ...state.historyStack,
      createSnapshot(state.currentJson, {
        ...currentBundles,
        rightKeys: Array.from(state.rightKeys),
        templateSlotKeys: [...state.templateSlotKeys],
        activeCloneSlotKeys: [...state.activeCloneSlotKeys],
      }),
    ].slice(-50);

    const restored = buildRestoredTreeState(state, nextSnapshot);
    set({
      ...restored,
      historyStack: newHistory,
      futureStack: newFuture,
      canUndo: true,
      canRedo: newFuture.length > 0,
    });

    await Promise.all([
      restoreBundlesFromSnapshot(nextSnapshot),
      syncTreeToDbAndNotify(nextSnapshot.nodes),
    ]);
  },

  applyBemClasses: async () => {
    const { currentJson, clickedKey, selectedKeys } = get();
    const targetKeys =
      selectedKeys.size > 0
        ? Array.from(selectedKeys)
        : clickedKey
          ? [clickedKey]
          : [null];

    const oldSyntheticByKey = new Map<string, string[]>();
    const collectOld = (list: HtmlNode[]) => {
      for (const n of list) {
        const k = n._key || "";
        const syns = (n.class || "")
          .trim()
          .split(/\s+/)
          .filter((c) => c && isSyntheticNodeClass(c));
        if (k && syns.length > 0) oldSyntheticByKey.set(k, syns);
        if (Array.isArray(n.children)) collectOld(n.children);
      }
    };
    collectOld(currentJson);

    let updated = currentJson;
    for (const key of targetKeys) {
      updated = applyBemClassesToSection(updated, key);
    }

    const [rawScss, rawJs] = await Promise.all([
      getGlobalScss().catch(() => ""),
      getGlobalJs().catch(() => ""),
    ]);

    let currentScss = rawScss || "";
    const currentJs = rawJs || "";

    if (oldSyntheticByKey.size > 0) {
      const usedInUpdated = new Set<string>();
      const collectUsed = (list: HtmlNode[]) => {
        for (const n of list) {
          (n.class || "")
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .forEach((c) => usedInUpdated.add(c));
          if (Array.isArray(n.children)) collectUsed(n.children);
        }
      };
      collectUsed(updated);

      const migrateWalk = (list: HtmlNode[]) => {
        for (const n of list) {
          const k = n._key || "";
          const oldSyns = k ? oldSyntheticByKey.get(k) : undefined;
          if (oldSyns && oldSyns.length > 0) {
            const newClasses = (n.class || "")
              .trim()
              .split(/\s+/)
              .filter(Boolean);
            const targetBem =
              newClasses.find((c) => c.includes("__")) || newClasses[0];

            for (const oldCls of oldSyns) {
              if (newClasses.includes(oldCls)) continue;
              if (
                targetBem &&
                hasClassInScss(currentScss, oldCls) &&
                !hasClassInScss(currentScss, targetBem)
              ) {
                const snippet = extractClassSnippet(currentScss, oldCls);
                const body = snippet
                  .replace(/^[^{]*\{/, "")
                  .replace(/\}[^}]*$/, "");
                currentScss = updateClassInGlobalScss(
                  currentScss,
                  targetBem,
                  `.${targetBem} {${body}}`,
                );
              }
              if (!usedInUpdated.has(oldCls)) {
                currentScss = updateClassInGlobalScss(currentScss, oldCls, "");
              }
            }
          }
          if (Array.isArray(n.children)) migrateWalk(n.children);
        }
      };
      migrateWalk(updated);
    }

    currentScss = deduplicateScssBlocks(currentScss);
    let prevScssForHistory: string | undefined;
    if (currentScss !== (rawScss || "")) {
      prevScssForHistory = rawScss || "";
      await persistGlobalScss(currentScss);
    }

    updated = pruneEmptyClassesFromNodes(updated, currentScss, currentJs);

    await get().persist(updated, true, { scss: prevScssForHistory });
  },

  clearCanvasTree: async (options) => {
    const preserveFonts = Boolean(options?.preserveFonts);

    const [prevScss, prevJs, prevFontsSettings] = await Promise.all([
      getGlobalScss().catch(() => ""),
      getGlobalJs().catch(() => ""),
      preserveFonts
        ? Promise.resolve(undefined)
        : getFontsSettings().catch(() => ({ fonts: [], defaultFont: "" })),
    ]);

    get().recordSnapshot({
      scss: prevScss,
      js: prevJs,
      ...(prevFontsSettings ? { fontsSettings: prevFontsSettings } : {}),
    });

    const nextScss = preserveFonts ? extractFontFaceBlocks(prevScss) : "";

    const tasks: Promise<unknown>[] = [
      deleteHtmlJson(DB_KEY),
      persistGlobalScss(nextScss),
      persistGlobalJs(""),
    ];

    if (!preserveFonts && prevFontsSettings) {
      const fontsList = prevFontsSettings.fonts || [];
      const removedLocalEntries = fontsList.filter((entry) =>
        /@font-face\s*\{/i.test(entry),
      );
      const nextFonts = fontsList.filter(
        (entry) => !/@font-face\s*\{/i.test(entry),
      );

      const remainingExternalFamilies = extractFontFamilies(nextFonts);
      const removedLocalFamilies = extractFontFamiliesFromCss(
        `${prevScss}\n${removedLocalEntries.join("\n")}`,
      );

      const shouldResetDefault =
        Boolean(prevFontsSettings.defaultFont) &&
        (nextFonts.length === 0 ||
          (removedLocalFamilies.includes(prevFontsSettings.defaultFont) &&
            !remainingExternalFamilies.includes(
              prevFontsSettings.defaultFont,
            )));

      const nextDefaultFont = shouldResetDefault
        ? ""
        : prevFontsSettings.defaultFont || "";

      if (
        nextFonts.length !== fontsList.length ||
        nextDefaultFont !== (prevFontsSettings.defaultFont || "")
      ) {
        tasks.push(
          persistFontsSettings({
            fonts: nextFonts,
            defaultFont: nextDefaultFont,
          }),
        );
      }
    }

    await Promise.all(tasks);

    const nextCollapsed = new Set<string>();
    set({
      currentJson: [],
      rightKeys: new Set(),
      templateSlotKeys: [],
      activeCloneSlotKeys: [],
      clickedKey: null,
      hoveredKey: null,
      activeSectionKey: null,
      isolatedExtraKeys: [],
      armedDonorKey: null,
      selectedKeys: new Set(),
      collapsedKeys: nextCollapsed,
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("plaza-tree-updated", {
          detail: { nodes: [], source: "aside-canvas" },
        }),
      );
    }
  },

  appendRawNodes: async (raw: HtmlNode | HtmlNode[]) => {
    try {
      const {
        currentJson,
        isSplit,
        rightKeys,
        keepMarkerAfterInsert,
        activeSectionKey,
        isolatedExtraKeys,
      } = get();
      const markerKey = findMarkerKeyInTree(currentJson);
      const markerInRightPane = Boolean(markerKey && rightKeys.has(markerKey));

      let insertAfterKey: string | null = null;
      if (!markerKey && activeSectionKey) {
        const lastValidExtra = [...isolatedExtraKeys]
          .reverse()
          .find((k) => Boolean(findNodeInTree(currentJson, k)));
        if (lastValidExtra) {
          insertAfterKey = lastValidExtra;
        } else if (findNodeInTree(currentJson, activeSectionKey)) {
          insertAfterKey = activeSectionKey;
        }
      }
      const insertAfterInRightPane = Boolean(
        insertAfterKey && rightKeys.has(insertAfterKey),
      );

      const [existingScss, existingJs] = await Promise.all([
        getGlobalScss().catch(() => ""),
        getGlobalJs().catch(() => ""),
      ]);

      const {
        nextTree,
        extractedScss,
        extractedScripts,
        addedRightKeys,
        replacedMarkerKey,
        insertedAfterKey,
        insertedNodeKeys,
      } = prepareAppendedNodes(currentJson, raw, isSplit, {
        markerKey,
        keepMarker: keepMarkerAfterInsert,
        markerInRightPane,
        insertAfterKey,
        insertAfterInRightPane,
        existingScss: existingScss || "",
        existingJs: existingJs || "",
      });

      let prevScssForHistory: string | undefined;
      let prevJsForHistory: string | undefined;

      const currentScss = existingScss || "";
      const nextScss = mergeScssWithoutDuplicates(currentScss, extractedScss);
      if (extractedScss) {
        await syncColorsFromScssToDb(extractedScss);
      }
      if (nextScss !== currentScss) {
        prevScssForHistory = currentScss;
        await persistGlobalScss(nextScss);
      }

      const currentJs = existingJs || "";
      if (extractedScripts.length > 0) {
        const nextBundle = mergeScriptsWithoutDuplicates(
          currentJs,
          extractedScripts,
        );
        if (nextBundle !== currentJs) {
          prevJsForHistory = currentJs;
          await persistGlobalJs(nextBundle);
        }
      }

      if (
        addedRightKeys.length > 0 ||
        (replacedMarkerKey && !keepMarkerAfterInsert) ||
        (insertedAfterKey && insertedNodeKeys.length > 0)
      ) {
        set((state) => {
          const next = new Set(state.rightKeys);
          if (replacedMarkerKey && !keepMarkerAfterInsert) {
            next.delete(replacedMarkerKey);
          }
          addedRightKeys.forEach((k) => next.add(k));
          const nextIsolatedExtraKeys =
            insertedAfterKey &&
            insertedNodeKeys.length > 0 &&
            state.activeSectionKey
              ? [
                  ...state.isolatedExtraKeys.filter(
                    (k) => !insertedNodeKeys.includes(k),
                  ),
                  ...insertedNodeKeys,
                ]
              : state.isolatedExtraKeys;
          return {
            rightKeys: next,
            isolatedExtraKeys: nextIsolatedExtraKeys,
            clickedKey:
              replacedMarkerKey &&
              !keepMarkerAfterInsert &&
              state.clickedKey === replacedMarkerKey
                ? null
                : state.clickedKey,
          };
        });
      }

      if (replacedMarkerKey) {
        get().showHud(
          keepMarkerAfterInsert
            ? "Inserted before marker!"
            : "Marker replaced with new node!",
          "success",
        );
      }

      await get().persist(nextTree, true, {
        scss: prevScssForHistory,
        js: prevJsForHistory,
      });
      return true;
    } catch (e) {
      console.error("[useCanvasStore] appendRawNodes error:", e);
      return false;
    }
  },

  appendNodesFromPath: async (path: string) => {
    try {
      const res = await fetch(path);
      if (!res.ok) return false;
      const raw = await res.json();
      return await get().appendRawNodes(raw);
    } catch (e) {
      console.error(`Error adding from ${path}:`, e);
      return false;
    }
  },
});
