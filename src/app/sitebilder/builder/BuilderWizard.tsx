"use client";

import React, { useMemo } from "react";
import {
  ButtonThemeMapping,
  useThemeMappingController,
} from "@/app/plaza/components/ThemeMapping";
import { Sparkles } from "../builderIcons";
import type { useModalAiSiteBuilder } from "../useModalAiSiteBuilder";
import { useBuilderWizard, type PhaseGate } from "./useBuilderWizard";
import { WIZARD_PHASES, type WizardPhase } from "./flowTypes";
import { Phase1Build } from "./phases/Phase1Build";
import { Phase5Refine } from "./phases/Phase5Refine";
import { Phase6Generate } from "./phases/Phase6Generate";
import { resolveBlockSlot } from "./zoneTree";

interface BuilderWizardProps {
  builder: ReturnType<typeof useModalAiSiteBuilder>;
}

export function BuilderWizard({ builder }: BuilderWizardProps) {
  const wizard = useBuilderWizard(builder);
  const { mapping: themeMapping } = useThemeMappingController();
  const topicId = wizard.topicId ?? "landing";

  const selectedVariants = useMemo(() => {
    const map = new Map<
      string,
      {
        displayMode?: string;
        layoutVariant?: string;
        headerArrangement?: string;
        headerLayoutMode?: string;
        footerLayoutMode?: string;
      }
    >();
    const areaId = wizard.selectedAreaId;
    if (!areaId) return map;

    for (const block of builder.blueprint) {
      const slot = resolveBlockSlot(
        block,
        wizard.zoneLayouts,
        wizard.deletedAreas,
        wizard.panels,
      );
      const targetSlot = slot ?? block.zoneSlot ?? block.zoneRole;
      if (!targetSlot) continue;
      if (targetSlot !== areaId && !targetSlot.startsWith(`${areaId}/`)) {
        continue;
      }
      if (!map.has(block.type)) {
        const hOpts = block.headerOptions as
          | { arrangement?: string; layoutMode?: string }
          | undefined;
        const fOpts = block.footerOptions as
          | { layoutMode?: string }
          | undefined;
        map.set(block.type, {
          displayMode: block.displayMode,
          layoutVariant: block.layoutVariant,
          headerArrangement: hOpts?.arrangement,
          headerLayoutMode: hOpts?.layoutMode,
          footerLayoutMode: fOpts?.layoutMode,
        });
      }
    }
    return map;
  }, [
    builder.blueprint,
    wizard.selectedAreaId,
    wizard.zoneLayouts,
    wizard.deletedAreas,
    wizard.panels,
  ]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0d111a]">
      <header className="sticky top-0 z-30 w-full border-b border-white/20 bg-[#0d111a]/90 backdrop-blur-md">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight text-white">
                AI Site Builder
              </h1>
              <p className="text-xs text-slate-400">
                Step-by-step page builder
              </p>
            </div>
          </div>

          <PhaseStepper
            currentPhase={wizard.phase}
            canGoToPhase={wizard.canGoToPhase}
            onGoToPhase={wizard.goToPhase}
          />

          <div
            className={
              builder.loading ? "pointer-events-none opacity-50" : undefined
            }
          >
            <ButtonThemeMapping />
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-5 sm:px-6 lg:px-8">
        {wizard.phase === 1 && (
          <Phase1Build
            panels={wizard.panels}
            topicId={topicId}
            topicSelected={wizard.topicSelected}
            blueprint={builder.blueprint}
            selectedAreaId={wizard.selectedAreaId}
            deletedAreas={wizard.deletedAreas}
            zoneLayouts={wizard.zoneLayouts}
            theme={themeMapping}
            density={builder.density}
            selectedVariants={selectedVariants}
            onSelectArea={wizard.selectArea}
            onToggleAreaDeleted={wizard.toggleAreaDeleted}
            onRestoreAllAreas={wizard.restoreAllAreas}
            onSetAreaLayout={wizard.setAreaLayout}
            onAddPanel={wizard.addPanel}
            onDuplicatePanel={wizard.duplicatePanel}
            onMovePanel={wizard.movePanel}
            onReset={wizard.resetWizard}
            onPickTopic={wizard.pickTopic}
            onResetTopic={wizard.resetTopic}
            onAddBlock={wizard.addBlockToSelectedArea}
            onAddLibraryNode={wizard.addLibraryNodeToSelectedArea}
            onRemoveBlock={wizard.removeBlock}
            onMoveBlockToArea={wizard.moveBlockToArea}
            onMoveBlockInArea={wizard.moveBlockInArea}
            onPickVariant={wizard.pickVariantForSelectedArea}
          />
        )}

        {wizard.phase === 2 && (
          <Phase5Refine
            panels={wizard.panels}
            blueprint={builder.blueprint}
            selectedUid={wizard.selectedForRefine}
            skeletonConfig={builder.skeletonConfig}
            zoneLayouts={wizard.zoneLayouts}
            deletedAreas={wizard.deletedAreas}
            theme={themeMapping}
            density={builder.density}
            loading={builder.loading}
            onSelect={wizard.selectForRefine}
            onMoveBlock={builder.handleMoveBlock}
            onRemoveBlock={builder.handleRemoveBlock}
            onUpdateBlock={builder.handleUpdateBlock}
            onReplaceBlock={wizard.replaceBlockInZone}
          />
        )}

        {wizard.phase === 3 && (
          <Phase6Generate
            topicId={topicId}
            onlyLibraryNodes={
              builder.blueprint.length > 0 &&
              builder.blueprint.every((b) => b.type === "library-node")
            }
            blueprintLength={builder.blueprint.length}
            prompt={builder.prompt}
            setPrompt={builder.setPrompt}
            usp={builder.usp}
            setUsp={builder.setUsp}
            audience={builder.audience}
            setAudience={builder.setAudience}
            tone={builder.tone}
            setTone={builder.setTone}
            language={builder.language}
            setLanguage={builder.setLanguage}
            density={builder.density}
            setDensity={builder.setDensity}
            motionLevel={builder.motionLevel}
            setMotionLevel={builder.setMotionLevel}
            parallaxScope={builder.parallaxScope}
            setParallaxScope={builder.setParallaxScope}
            bgMediaMode={builder.bgMediaMode}
            setBgMediaMode={builder.setBgMediaMode}
            applyTopicPreset={builder.applyTopicPreset}
            clearCanvasFirst={builder.clearCanvasFirst}
            setClearCanvasFirst={builder.setClearCanvasFirst}
            loading={builder.loading}
            stepText={builder.stepText}
            progress={builder.progress}
            completedCount={builder.completedCount}
            totalCount={builder.totalCount}
            error={builder.error}
            onGenerate={() =>
              builder.handleGenerate({
                zoneLayouts: wizard.zoneLayouts,
                deletedAreas: wizard.deletedAreas,
                panels: wizard.panels,
              })
            }
          />
        )}
      </main>
    </div>
  );
}

function PhaseStepper({
  currentPhase,
  canGoToPhase,
  onGoToPhase,
}: {
  currentPhase: WizardPhase;
  canGoToPhase: (target: WizardPhase) => PhaseGate;
  onGoToPhase: (target: WizardPhase) => boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {WIZARD_PHASES.map((p, idx) => {
        const isActive = p.id === currentPhase;
        const isPast = p.id < currentPhase;
        const gate = isActive
          ? { allowed: true, reason: null }
          : canGoToPhase(p.id);
        const clickable = !isActive && gate.allowed;

        return (
          <React.Fragment key={p.id}>
            {idx > 0 && (
              <div
                className={[
                  "h-px w-4",
                  isPast ? "bg-indigo-400/60" : "bg-white/20",
                ].join(" ")}
              />
            )}
            <button
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onGoToPhase(p.id)}
              title={!gate.allowed ? gate.reason ?? undefined : undefined}
              className={[
                "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium transition-colors",
                isActive
                  ? "border-indigo-400 bg-indigo-500/20 text-white"
                  : clickable
                    ? isPast
                      ? "cursor-pointer border-emerald-400/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                      : "cursor-pointer border-white/25 bg-white/[0.03] text-slate-300 hover:border-white/40 hover:bg-white/[0.06]"
                    : "cursor-not-allowed border-white/20 bg-white/[0.02] text-slate-400",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold",
                  isActive
                    ? "bg-indigo-500 text-white"
                    : isPast
                      ? "bg-emerald-500/30 text-emerald-200"
                      : "bg-white/10 text-slate-400",
                ].join(" ")}
              >
                {isPast ? "✓" : p.id}
              </span>
              <span className="hidden sm:inline">{p.label}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}