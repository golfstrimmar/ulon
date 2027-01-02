"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ArchetypeId } from "../aiSiteBuilderPresets";
import type {
  CorporateBlueprintItem,
  WorkspaceBlockType,
} from "../corporate/corporatePresets";
import type {
  ActiveSkeletonConfig,
  SkeletonZoneRole,
} from "../skeletons/pageSkeletonPresets";
import { useSkeletonLayoutStore } from "./useSkeletonLayoutStore";
import { ZONE_LABELS, zoneIsMulti } from "./zoneModel";
import type { WizardPhase } from "./flowTypes";
import {
  createDefaultPanels,
  getPanelRoleForArea,
  type BuilderPanel,
} from "./panelModel";
import type { ZoneLayoutVariantId } from "./zoneLayoutVariants";
import {
  buildZoneTree,
  collectLeafIds,
  getAreaDepth,
  getChildrenSpec,
  resolveBlockSlot,
} from "./zoneTree";

export interface BuilderApiForWizard {
  blueprint: CorporateBlueprintItem[];
  skeletonConfig: ActiveSkeletonConfig;
  setSkeletonConfig: (config: ActiveSkeletonConfig) => void;
  setArchetype: (id: ArchetypeId) => void;
  setSelectedBlockUid: (uid: string | null) => void;
  handleAddBlock: (
    type: WorkspaceBlockType,
    overrides?: Partial<CorporateBlueprintItem>,
    allowDuplicate?: boolean,
  ) => void;
  handleRemoveBlock: (uid: string) => void;
  handleUpdateBlock: (
    uid: string,
    patch: Partial<CorporateBlueprintItem>,
  ) => void;
  handleReorderBlock: (sourceUid: string, targetIndex: number) => void;
  handleClearBlueprint: () => void;
}

const PENDING_TIMEOUT_MS = 250;

interface PendingAdd {
  type: WorkspaceBlockType;
  zoneRole: SkeletonZoneRole;
  zoneSlot: string;
  prevUids: Set<string>;
}

export interface PhaseGate {
  allowed: boolean;
  reason: string | null;
}

export interface VariantPick {
  displayMode?: string;
  layoutVariant?: string;
  headerArrangement?: string;
  headerLayoutMode?: string;
  footerLayoutMode?: string;
  heroAsSlider?: boolean;
}

function isAreaOrChild(
  candidate: string | undefined,
  parentId: string,
): boolean {
  if (!candidate) return false;
  return candidate === parentId || candidate.startsWith(`${parentId}/`);
}

export function useBuilderWizard(builder: BuilderApiForWizard) {
  const {
    blueprint,
    skeletonConfig,
    setArchetype,
    setSelectedBlockUid,
    handleAddBlock,
    handleRemoveBlock,
    handleUpdateBlock,
    handleReorderBlock,
    handleClearBlueprint,
  } = builder;

  const [phase, setPhase] = useState<WizardPhase>(1);
  const [panels, setPanels] = useState<BuilderPanel[]>(() =>
    createDefaultPanels(),
  );
  const panelSeqRef = useRef(1);
  const [topicId, setTopicId] = useState<ArchetypeId>("landing");
  const [topicSelected, setTopicSelected] = useState(false);
  const [mixedTopics, setMixedTopics] = useState<ArchetypeId[]>([]);
  const [deletedAreas, setDeletedAreas] = useState<Set<string>>(new Set());
  const [zoneLayouts, setZoneLayouts] = useState<
    Map<string, ZoneLayoutVariantId>
  >(new Map());
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>("main");
  const [selectedForRefine, setSelectedForRefine] = useState<string | null>(
    null,
  );
  const [pendingAdd, setPendingAdd] = useState<PendingAdd | null>(null);

  useEffect(() => {
    if (!pendingAdd) return;
    const newBlock = blueprint.find((b) => !pendingAdd.prevUids.has(b.uid));
    if (!newBlock) {
      const t = setTimeout(() => {
        setPendingAdd((p) => (p === pendingAdd ? null : p));
      }, PENDING_TIMEOUT_MS);
      return () => clearTimeout(t);
    }
    if (
      newBlock.zoneRole !== pendingAdd.zoneRole ||
      newBlock.zoneSlot !== pendingAdd.zoneSlot
    ) {
      handleUpdateBlock(newBlock.uid, {
        zoneRole: pendingAdd.zoneRole,
        zoneSlot: pendingAdd.zoneSlot,
      });
    }
    setPendingAdd(null);
  }, [blueprint, pendingAdd, handleUpdateBlock]);

  const skeletonId = skeletonConfig.skeletonId;

  const canGoToPhase = useCallback(
    (target: WizardPhase): PhaseGate => {
      if (target === 1) {
        return { allowed: true, reason: null };
      }
      if (blueprint.length === 0) {
        return { allowed: false, reason: "Add at least one block" };
      }
      return { allowed: true, reason: null };
    },
    [blueprint.length],
  );

  const goToPhase = useCallback(
    (target: WizardPhase): boolean => {
      const gate = canGoToPhase(target);
      if (!gate.allowed) return false;
      if (target !== 2) setSelectedForRefine(null);
      setPhase(target);
      return true;
    },
    [canGoToPhase],
  );

  const resolveTargetLeafId = useCallback(
    (areaId: string): string | null => {
      const rootId = areaId.split("/")[0];
      const panel = panels.find((p) => p.id === rootId);
      const role = panel?.role ?? getPanelRoleForArea(areaId, panels);
      const label = panel?.label ?? ZONE_LABELS[role] ?? rootId;
      const tree = buildZoneTree(
        rootId,
        role,
        label,
        zoneLayouts,
        deletedAreas,
      );
      if (!tree) return null;
      const leafIds = collectLeafIds(tree);
      if (leafIds.length === 0) return null;
      if (leafIds.includes(areaId)) return areaId;
      const childMatch = leafIds.find((id) => id.startsWith(`${areaId}/`));
      return childMatch ?? leafIds[0];
    },
    [panels, zoneLayouts, deletedAreas],
  );

  const addPanel = useCallback(() => {
    const seq = panelSeqRef.current++;
    const newPanelId = `panel-${seq}`;
    const newPanel: BuilderPanel = {
      id: newPanelId,
      role: "main",
      label: `Panel ${seq}`,
    };
    setPanels((prev) => {
      const footerIdx = prev.findIndex((p) => p.role === "footer");
      if (footerIdx === -1) return [...prev, newPanel];
      return [
        ...prev.slice(0, footerIdx),
        newPanel,
        ...prev.slice(footerIdx),
      ];
    });
    setSelectedAreaId(newPanelId);
  }, []);

  const duplicatePanel = useCallback((panelId: string) => {
    const seq = panelSeqRef.current++;
    const newId = `${panelId}-copy-${seq}`;

    setPanels((prev) => {
      const idx = prev.findIndex((p) => p.id === panelId);
      if (idx === -1) return prev;
      const orig = prev[idx];
      const baseLabel = orig.label.replace(
        /\s*\((?:copy|копия)(?:\s+\d+)?\)$/,
        "",
      );
      const copy: BuilderPanel = {
        id: newId,
        role: orig.role,
        label: `${baseLabel} (copy)`,
      };
      return [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)];
    });

    setZoneLayouts((prev) => {
      const next = new Map(prev);
      const prefix = `${panelId}/`;
      for (const [k, v] of prev.entries()) {
        if (k === panelId) {
          next.set(newId, v);
        } else if (k.startsWith(prefix)) {
          next.set(`${newId}/${k.slice(prefix.length)}`, v);
        }
      }
      return next;
    });

    setDeletedAreas((prev) => {
      const next = new Set(prev);
      const prefix = `${panelId}/`;
      for (const k of prev) {
        if (k.startsWith(prefix)) {
          next.add(`${newId}/${k.slice(prefix.length)}`);
        }
      }
      return next;
    });

    useSkeletonLayoutStore.getState().copyAreaDimensions(panelId, newId);
  }, []);

  const movePanel = useCallback(
    (panelId: string, direction: "up" | "down") => {
      setPanels((prev) => {
        const visibleIndices = prev
          .map((p, idx) => (!deletedAreas.has(p.id) ? idx : -1))
          .filter((idx) => idx !== -1);
        const posInVisible = visibleIndices.findIndex(
          (idx) => prev[idx].id === panelId,
        );
        if (posInVisible === -1) return prev;
        const targetVisiblePos =
          direction === "up" ? posInVisible - 1 : posInVisible + 1;
        if (
          targetVisiblePos < 0 ||
          targetVisiblePos >= visibleIndices.length
        ) {
          return prev;
        }
        const fromIdx = visibleIndices[posInVisible];
        const toIdx = visibleIndices[targetVisiblePos];
        const next = [...prev];
        [next[fromIdx], next[toIdx]] = [next[toIdx], next[fromIdx]];
        return next;
      });
    },
    [deletedAreas],
  );

  const pickTopic = useCallback(
    (id: ArchetypeId) => {
      setArchetype(id);
      setTopicId(id);
      setTopicSelected(true);
      setMixedTopics([]);
    },
    [setArchetype],
  );

  const resetTopic = useCallback(() => {
    setArchetype("landing");
    setTopicId("landing");
    setTopicSelected(false);
    setMixedTopics([]);
  }, [setArchetype]);

  const toggleAreaDeleted = useCallback(
    (areaId: string) => {
      const wasDeleted = deletedAreas.has(areaId);
      setDeletedAreas((prev) => {
        const next = new Set(prev);
        if (next.has(areaId)) {
          next.delete(areaId);
        } else {
          next.add(areaId);
          for (const key of Array.from(next)) {
            if (key.startsWith(`${areaId}/`)) {
              next.delete(key);
            }
          }

          const parts = areaId.split("/");
          if (parts.length > 1) {
            const parentId = parts.slice(0, -1).join("/");
            const parentLayout = zoneLayouts.get(parentId) ?? "auto";
            const specs = getChildrenSpec(parentLayout);
            if (
              specs.length > 0 &&
              specs.every((sp) => next.has(`${parentId}/${sp.suffix}`))
            ) {
              next.add(parentId);
              specs.forEach((sp) => next.delete(`${parentId}/${sp.suffix}`));
            }
          }
        }
        return next;
      });

      if (!wasDeleted) {
        setSelectedAreaId((prevSel) => {
          if (
            !prevSel ||
            (prevSel !== areaId && !prevSel.startsWith(`${areaId}/`))
          ) {
            return prevSel;
          }
          const parts = areaId.split("/");
          if (parts.length <= 1) return null;
          const parentId = parts.slice(0, -1).join("/");
          const parentLayout = zoneLayouts.get(parentId) ?? "auto";
          const specs = getChildrenSpec(parentLayout);
          const allSiblingsDeleted =
            specs.length > 0 &&
            specs.every((sp) => {
              const childId = `${parentId}/${sp.suffix}`;
              return childId === areaId || deletedAreas.has(childId);
            });
          if (allSiblingsDeleted) {
            return parts.length > 2 ? parts.slice(0, -2).join("/") : null;
          }
          return parentId;
        });

        blueprint
          .filter((b) => {
            const slot = b.zoneSlot ?? b.zoneRole;
            return isAreaOrChild(slot, areaId);
          })
          .forEach((b) => handleRemoveBlock(b.uid));
      }
    },
    [blueprint, deletedAreas, zoneLayouts, handleRemoveBlock],
  );

  const restoreAllAreas = useCallback(() => {
    setDeletedAreas(new Set());
  }, []);

  const setAreaLayout = useCallback(
    (areaId: string, variantId: ZoneLayoutVariantId) => {
      if (
        getAreaDepth(areaId) >= 2 &&
        variantId !== "auto" &&
        variantId !== "full-width"
      ) {
        return;
      }

      const specs = getChildrenSpec(variantId);

      setZoneLayouts((prev) => {
        const next = new Map(prev);
        for (const key of Array.from(next.keys())) {
          if (key.startsWith(`${areaId}/`)) {
            next.delete(key);
          }
        }
        if (variantId === "auto") {
          next.delete(areaId);
        } else {
          next.set(areaId, variantId);
        }
        return next;
      });

      setDeletedAreas((prev) => {
        const next = new Set(prev);
        for (const key of Array.from(next)) {
          if (key.startsWith(`${areaId}/`)) {
            next.delete(key);
          }
        }
        return next;
      });

      if (specs.length === 0) {
        blueprint.forEach((b) => {
          const slot = b.zoneSlot ?? b.zoneRole;
          if (slot && slot.startsWith(`${areaId}/`)) {
            handleUpdateBlock(b.uid, { zoneSlot: areaId });
          }
        });
      } else {
        blueprint.forEach((b) => {
          const slot = b.zoneSlot ?? b.zoneRole;
          if (slot === areaId) {
            handleUpdateBlock(b.uid, { zoneSlot: `${areaId}/0` });
          } else if (slot && slot.startsWith(`${areaId}/`)) {
            const rel = slot.slice(areaId.length + 1).split("/");
            const idx = Number(rel[0]);
            if (Number.isFinite(idx) && idx >= specs.length) {
              handleUpdateBlock(b.uid, {
                zoneSlot: `${areaId}/${specs.length - 1}`,
              });
            } else if (rel.length > 1) {
              handleUpdateBlock(b.uid, {
                zoneSlot: `${areaId}/${rel[0]}`,
              });
            }
          }
        });
      }
    },
    [blueprint, handleUpdateBlock],
  );

  const selectArea = useCallback((areaId: string | null) => {
    setSelectedAreaId(areaId);
  }, []);

  const addBlockToSelectedArea = useCallback(
    (type: WorkspaceBlockType, explicitAreaId?: string) => {
      const rawAreaId = explicitAreaId ?? selectedAreaId;
      if (!rawAreaId) return;
      const areaId = resolveTargetLeafId(rawAreaId);
      if (!areaId) return;
      const rootRole = getPanelRoleForArea(areaId, panels);
      const prevUids = new Set(blueprint.map((b) => b.uid));

      if (!zoneIsMulti(rootRole)) {
        blueprint
          .filter((b) => (b.zoneSlot ?? b.zoneRole) === areaId)
          .forEach((b) => handleRemoveBlock(b.uid));
      }

      setPendingAdd({
        type,
        zoneRole: rootRole,
        zoneSlot: areaId,
        prevUids,
      });
      handleAddBlock(type, { zoneRole: rootRole, zoneSlot: areaId });
    },
    [
      selectedAreaId,
      resolveTargetLeafId,
      panels,
      blueprint,
      handleRemoveBlock,
      handleAddBlock,
    ],
  );

  const addLibraryNodeToSelectedArea = useCallback(
    (
      node: { name: string; path: string; category: string },
      explicitAreaId?: string,
    ) => {
      const rawAreaId = explicitAreaId ?? selectedAreaId;
      if (!rawAreaId) return;
      const areaId = resolveTargetLeafId(rawAreaId);
      if (!areaId) return;
      const rootRole = getPanelRoleForArea(areaId, panels);
      const prevUids = new Set(blueprint.map((b) => b.uid));

      setPendingAdd({
        type: "library-node",
        zoneRole: rootRole,
        zoneSlot: areaId,
        prevUids,
      });
      handleAddBlock("library-node", {
        zoneRole: rootRole,
        zoneSlot: areaId,
        libraryNodePath: node.path,
        libraryNodeName: node.name,
        libraryNodeCategory: node.category,
      });
    },
    [
      selectedAreaId,
      resolveTargetLeafId,
      panels,
      blueprint,
      handleAddBlock,
    ],
  );

  const removeBlock = useCallback(
    (uid: string) => {
      handleRemoveBlock(uid);
    },
    [handleRemoveBlock],
  );

  const moveBlockToArea = useCallback(
    (uid: string, targetAreaId: string, beforeUid?: string) => {
      const block = blueprint.find((b) => b.uid === uid);
      if (!block) return;
      const targetRole = getPanelRoleForArea(targetAreaId, panels);
      if (block.zoneRole !== targetRole || block.zoneSlot !== targetAreaId) {
        handleUpdateBlock(uid, {
          zoneRole: targetRole,
          zoneSlot: targetAreaId,
        });
      }
      if (beforeUid && beforeUid !== uid) {
        const targetIndex = blueprint.findIndex((b) => b.uid === beforeUid);
        if (targetIndex >= 0) {
          handleReorderBlock(uid, targetIndex);
        }
      } else if (!beforeUid && block.zoneSlot !== targetAreaId) {
        handleReorderBlock(uid, blueprint.length);
      }
    },
    [blueprint, panels, handleUpdateBlock, handleReorderBlock],
  );

  const moveBlockInArea = useCallback(
    (uid: string, direction: "up" | "down") => {
      const block = blueprint.find((b) => b.uid === uid);
      if (!block) return;
      const slot = resolveBlockSlot(block, zoneLayouts, deletedAreas, panels);
      if (!slot) return;

      const slotBlocks = blueprint.filter(
        (b) => resolveBlockSlot(b, zoneLayouts, deletedAreas, panels) === slot,
      );
      const pos = slotBlocks.findIndex((b) => b.uid === uid);
      if (pos < 0) return;
      const neighbor =
        direction === "up" ? slotBlocks[pos - 1] : slotBlocks[pos + 1];
      if (!neighbor) return;

      const neighborIdx = blueprint.findIndex((b) => b.uid === neighbor.uid);
      if (neighborIdx < 0) return;
      handleReorderBlock(uid, direction === "up" ? neighborIdx : neighborIdx + 1);
    },
    [blueprint, zoneLayouts, deletedAreas, panels, handleReorderBlock],
  );

  const replaceBlockInZone = useCallback(
    (uid: string, newType: WorkspaceBlockType) => {
      const block = blueprint.find((b) => b.uid === uid);
      if (!block) return;
      const zoneRole = block.zoneRole ?? "main";
      const zoneSlot = block.zoneSlot ?? zoneRole;
      const prevUids = new Set(blueprint.map((b) => b.uid));

      handleRemoveBlock(uid);
      setPendingAdd({ type: newType, zoneRole, zoneSlot, prevUids });
      handleAddBlock(newType, { zoneRole, zoneSlot });
    },
    [blueprint, handleRemoveBlock, handleAddBlock],
  );

  const toggleMixedTopic = useCallback((id: ArchetypeId) => {
    setMixedTopics((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );
  }, []);

  const selectForRefine = useCallback(
    (uid: string | null) => {
      setSelectedForRefine(uid);
      setSelectedBlockUid(uid);
    },
    [setSelectedBlockUid],
  );

  const resetWizard = useCallback(() => {
    setPhase(1);
    setPanels(createDefaultPanels());
    panelSeqRef.current = 1;
    setTopicId("landing");
    setTopicSelected(false);
    useSkeletonLayoutStore.getState().reset();
    setMixedTopics([]);
    setDeletedAreas(new Set());
    setZoneLayouts(new Map());
    setSelectedAreaId("main");
    setSelectedForRefine(null);
    setPendingAdd(null);
    handleClearBlueprint();
    setSelectedBlockUid(null);
  }, [handleClearBlueprint, setSelectedBlockUid]);

  /**
   * Клик по превью карточки монолита в фазе 1.
   * ВСЕГДА добавляет новый блок с выбранным вариантом (многократное добавление).
   * Для header/footer мержит headerOptions/footerOptions, для hero — heroAsSlider.
   */
  const pickVariantForSelectedArea = useCallback(
    (
      type: WorkspaceBlockType,
      variant: VariantPick,
      explicitAreaId?: string,
    ) => {
      const rawAreaId = explicitAreaId ?? selectedAreaId;
      if (!rawAreaId) return;
      const areaId = resolveTargetLeafId(rawAreaId);
      if (!areaId) return;

      const rootRole = getPanelRoleForArea(areaId, panels);
      const prevUids = new Set(blueprint.map((b) => b.uid));

      if (!zoneIsMulti(rootRole)) {
        blueprint
          .filter((b) => (b.zoneSlot ?? b.zoneRole) === areaId)
          .forEach((b) => handleRemoveBlock(b.uid));
      }

      const overrides: Partial<CorporateBlueprintItem> = {
        zoneRole: rootRole,
        zoneSlot: areaId,
      };

      if (variant.displayMode !== undefined) {
        overrides.displayMode =
          variant.displayMode as CorporateBlueprintItem["displayMode"];
      }
      if (variant.layoutVariant !== undefined) {
        overrides.layoutVariant =
          variant.layoutVariant as CorporateBlueprintItem["layoutVariant"];
      }
      if (
        variant.headerArrangement !== undefined ||
        variant.headerLayoutMode !== undefined
      ) {
        overrides.headerOptions = {
          ...(variant.headerArrangement !== undefined
            ? { arrangement: variant.headerArrangement }
            : {}),
          ...(variant.headerLayoutMode !== undefined
            ? { layoutMode: variant.headerLayoutMode }
            : {}),
        } as CorporateBlueprintItem["headerOptions"];
      }
      if (variant.footerLayoutMode !== undefined) {
        overrides.footerOptions = {
          layoutMode: variant.footerLayoutMode,
        } as CorporateBlueprintItem["footerOptions"];
      }
      if (variant.heroAsSlider !== undefined) {
        overrides.heroAsSlider = variant.heroAsSlider;
      }

      setPendingAdd({
        type,
        zoneRole: rootRole,
        zoneSlot: areaId,
        prevUids,
      });
      handleAddBlock(type, overrides, true);
    },
    [
      selectedAreaId,
      resolveTargetLeafId,
      blueprint,
      panels,
      handleRemoveBlock,
      handleAddBlock,
    ],
  );

  return {
    phase,
    panels,
    topicId,
    topicSelected,
    mixedTopics,
    deletedAreas,
    zoneLayouts,
    selectedAreaId,
    selectedForRefine,
    skeletonId,
    canGoToPhase,
    goToPhase,
    addPanel,
    duplicatePanel,
    movePanel,
    pickTopic,
    resetTopic,
    toggleAreaDeleted,
    restoreAllAreas,
    setAreaLayout,
    selectArea,
    addBlockToSelectedArea,
    addLibraryNodeToSelectedArea,
    removeBlock,
    moveBlockToArea,
    moveBlockInArea,
    replaceBlockInZone,
    toggleMixedTopic,
    selectForRefine,
    resetWizard,
    pickVariantForSelectedArea,
  };
}

export type BuilderWizardApi = ReturnType<typeof useBuilderWizard>;