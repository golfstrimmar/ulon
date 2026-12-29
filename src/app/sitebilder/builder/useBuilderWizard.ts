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

export interface BuilderApiForWizard {
  blueprint: CorporateBlueprintItem[];
  skeletonConfig: ActiveSkeletonConfig;
  setSkeletonConfig: (config: ActiveSkeletonConfig) => void;
  setArchetype: (id: ArchetypeId) => void;
  setSelectedBlockUid: (uid: string | null) => void;
  handleAddBlock: (type: WorkspaceBlockType) => void;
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
  prevUids: Set<string>;
}

export interface PhaseGate {
  allowed: boolean;
  reason: string | null;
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
  const [selectedZoneRole, setSelectedZoneRole] =
    useState<SkeletonZoneRole | null>(null);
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
    if (newBlock.zoneRole !== pendingAdd.zoneRole) {
      handleUpdateBlock(newBlock.uid, { zoneRole: pendingAdd.zoneRole });
    }
    setPendingAdd(null);
  }, [blueprint, pendingAdd, handleUpdateBlock]);

  const skeletonId = skeletonConfig.skeletonId;

  const canGoToPhase = useCallback(
    (target: WizardPhase): PhaseGate => {
      if (target === 1) return { allowed: true, reason: null };
      if (!skeletonPicked) {
        return { allowed: false, reason: "Сначала выберите каркас" };
      }
      if (target === 2) return { allowed: true, reason: null };
      if (!topicId) {
        return { allowed: false, reason: "Сначала выберите тематику" };
      }
      if (target === 3) return { allowed: true, reason: null };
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
      if (target !== 3) setSelectedZoneRole(null);
      if (target !== 4) setSelectedForRefine(null);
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
      setSelectedZoneRole(null);
      setSelectedForRefine(null);
      setPendingAdd(null);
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

  const selectZone = useCallback((role: SkeletonZoneRole | null) => {
    setSelectedZoneRole(role);
  }, []);

  const addBlockToSelectedZone = useCallback(
    (type: WorkspaceBlockType) => {
      const role = selectedZoneRole;
      if (!role) return;
      const prevUids = new Set(blueprint.map((b) => b.uid));

      if (!zoneIsMulti(role)) {
        blueprint
          .filter((b) => b.zoneRole === role)
          .forEach((b) => handleRemoveBlock(b.uid));
      }

      setPendingAdd({ type, zoneRole: role, prevUids });
      handleAddBlock(type);
    },
    [selectedZoneRole, blueprint, handleRemoveBlock, handleAddBlock],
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
      const prevUids = new Set(blueprint.map((b) => b.uid));

      handleRemoveBlock(uid);
      setPendingAdd({ type: newType, zoneRole, prevUids });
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
    setSelectedZoneRole(null);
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
    selectedZoneRole,
    selectedForRefine,
    skeletonId,
    canGoToPhase,
    goToPhase,
    pickSkeleton,
    pickTopic,
    selectZone,
    addBlockToSelectedZone,
    removeBlock,
    replaceBlockInZone,
    toggleMixedTopic,
    selectForRefine,
    resetWizard,
  };
}

export type BuilderWizardApi = ReturnType<typeof useBuilderWizard>;