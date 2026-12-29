"use client";

import { useCallback, useEffect, useState } from "react";
import type { ArchetypeId } from "../aiSiteBuilderPresets";
import type {
  CorporateBlueprintItem,
  WorkspaceBlockType,
} from "../corporate/corporatePresets";
import {
  createDefaultSkeletonConfig,
  type ActiveSkeletonConfig,
  type SkeletonZoneRole,
} from "../skeletons/pageSkeletonPresets";
import { findComposition } from "./compositions";
import { zoneIsMulti } from "./zoneModel";
import type { WizardPhase } from "./flowTypes";
import type { ZoneLayoutVariantId } from "./zoneLayoutVariants";
import {
  getAreaDepth,
  getChildrenSpec,
  getRootZoneRole,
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
  ) => void;
  handleRemoveBlock: (uid: string) => void;
  handleUpdateBlock: (
    uid: string,
    patch: Partial<CorporateBlueprintItem>,
  ) => void;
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

function isAreaOrChild(candidate: string | undefined, parentId: string): boolean {
  if (!candidate) return false;
  return candidate === parentId || candidate.startsWith(`${parentId}/`);
}

export function useBuilderWizard(builder: BuilderApiForWizard) {
  const {
    blueprint,
    skeletonConfig,
    setSkeletonConfig,
    setArchetype,
    setSelectedBlockUid,
    handleAddBlock,
    handleRemoveBlock,
    handleUpdateBlock,
    handleClearBlueprint,
  } = builder;

  const [phase, setPhase] = useState<WizardPhase>(1);
  const [skeletonPicked, setSkeletonPicked] = useState(false);
  const [topicId, setTopicId] = useState<ArchetypeId | null>(null);
  const [mixedTopics, setMixedTopics] = useState<ArchetypeId[]>([]);
  const [deletedAreas, setDeletedAreas] = useState<Set<string>>(new Set());
  const [zoneLayouts, setZoneLayouts] = useState<
    Map<string, ZoneLayoutVariantId>
  >(new Map());
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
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
      if (target === 1) return { allowed: true, reason: null };
      if (!skeletonPicked) {
        return { allowed: false, reason: "Сначала выберите скелетон" };
      }
      if (target === 2) return { allowed: true, reason: null };
      if (!topicId) {
        return { allowed: false, reason: "Сначала выберите тематику" };
      }
      if (target === 3 || target === 4) {
        return { allowed: true, reason: null };
      }
      if (blueprint.length === 0) {
        return { allowed: false, reason: "Добавьте хотя бы один блок" };
      }
      return { allowed: true, reason: null };
    },
    [skeletonPicked, topicId, blueprint.length],
  );

  const goToPhase = useCallback(
    (target: WizardPhase): boolean => {
      const gate = canGoToPhase(target);
      if (!gate.allowed) return false;
      if (target !== 4) setSelectedAreaId(null);
      if (target !== 5) setSelectedForRefine(null);
      setPhase(target);
      return true;
    },
    [canGoToPhase],
  );

  const pickSkeleton = useCallback(
    (id: string) => {
      if (!findComposition(id)) return;
      setSkeletonConfig(createDefaultSkeletonConfig(id));
      setSkeletonPicked(true);
      handleClearBlueprint();
      setSelectedBlockUid(null);
      setSelectedAreaId(null);
      setSelectedForRefine(null);
      setPendingAdd(null);
      setDeletedAreas(new Set());
      setZoneLayouts(new Map());
      setPhase(2);
    },
    [setSkeletonConfig, handleClearBlueprint, setSelectedBlockUid],
  );

  const pickTopic = useCallback(
    (id: ArchetypeId) => {
      setArchetype(id);
      setTopicId(id);
      setMixedTopics([]);
      setPhase(3);
    },
    [setArchetype],
  );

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
    (type: WorkspaceBlockType) => {
      const areaId = selectedAreaId;
      if (!areaId) return;
      const rootRole = getRootZoneRole(areaId);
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
    [selectedAreaId, blueprint, handleRemoveBlock, handleAddBlock],
  );

  const addLibraryNodeToSelectedArea = useCallback(
    (node: { name: string; path: string; category: string }) => {
      const areaId = selectedAreaId;
      if (!areaId) return;
      const rootRole = getRootZoneRole(areaId);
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
    [selectedAreaId, blueprint, handleAddBlock],
  );

  const removeBlock = useCallback(
    (uid: string) => {
      handleRemoveBlock(uid);
    },
    [handleRemoveBlock],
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
      handleAddBlock(newType);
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
    setSkeletonPicked(false);
    setTopicId(null);
    setMixedTopics([]);
    setDeletedAreas(new Set());
    setZoneLayouts(new Map());
    setSelectedAreaId(null);
    setSelectedForRefine(null);
    setPendingAdd(null);
    handleClearBlueprint();
    setSelectedBlockUid(null);
  }, [handleClearBlueprint, setSelectedBlockUid]);

  return {
    phase,
    skeletonPicked,
    topicId,
    mixedTopics,
    deletedAreas,
    zoneLayouts,
    selectedAreaId,
    selectedForRefine,
    skeletonId,
    canGoToPhase,
    goToPhase,
    pickSkeleton,
    pickTopic,
    toggleAreaDeleted,
    restoreAllAreas,
    setAreaLayout,
    selectArea,
    addBlockToSelectedArea,
    addLibraryNodeToSelectedArea,
    removeBlock,
    replaceBlockInZone,
    toggleMixedTopic,
    selectForRefine,
    resetWizard,
  };
}

export type BuilderWizardApi = ReturnType<typeof useBuilderWizard>;